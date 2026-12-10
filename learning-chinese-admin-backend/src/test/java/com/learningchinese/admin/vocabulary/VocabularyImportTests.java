package com.learningchinese.admin.vocabulary;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ActiveProfiles("test")
@SpringBootTest
class VocabularyImportTests {

    @Autowired VocabularyImportController imports;
    @Autowired VocabularyImportStore store;
    @Autowired VocabularyController vocabulary;
    @Autowired JdbcClient jdbc;

    @Test
    void previewsUtf8AndImportsTheSameRequestOnlyOnce() throws Exception {
        var file = csv("\uFEFFhanzi,pinyin,meaning_vi,level\r\n你好,nǐ hǎo,\"xin chào, chào bạn\n\"\"chào\"\"\",hsk1\r\n");
        var preview = imports.preview(file);
        var row = preview.rows().getFirst();
        assertEquals(0, preview.invalidCount());
        assertEquals(2, row.line());
        assertEquals("xin chào, chào bạn\n\"chào\"", row.meaningVi());
        assertEquals("HSK1", row.level());
        assertEquals("DRAFT", row.status());
        assertEquals(0, countWord("你好"));

        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = workers.submit(() -> imports.importFile(file, preview.importId()));
            var retry = workers.submit(() -> imports.importFile(file, preview.importId()));
            assertEquals(1, first.get(10, TimeUnit.SECONDS).importedCount());
            assertEquals(1, retry.get(10, TimeUnit.SECONDS).importedCount());
        }
        assertEquals(1, countWord("你好"));
        assertEquals(1, jdbc.sql("SELECT level_id FROM vocabulary WHERE hanzi = ?")
                .param("你好").query(Integer.class).single());
        assertThrows(VocabularyCsv.InvalidFile.class, () -> imports.importFile(csv("different"), preview.importId()));
    }

    @Test
    void importsPartOfSpeechWithABlankLevelAndAcceptsFilesWithoutOptionalColumns() throws Exception {
        var withPartOfSpeech = csv("hanzi,pinyin,meaning_vi,part_of_speech,level_id\n学习,xuéxí,học tập,Động từ,\n");
        var preview = imports.preview(withPartOfSpeech);
        var row = preview.rows().getFirst();
        assertEquals(0, preview.invalidCount());
        assertEquals("Động từ", row.partOfSpeech());
        assertNull(row.levelId());
        assertEquals(1, imports.importFile(withPartOfSpeech, preview.importId()).importedCount());
        assertEquals("Động từ", jdbc.sql("""
                SELECT part_of_speech FROM vocabulary
                WHERE hanzi = ? AND level_id IS NULL
                """).param("学习").query(String.class).single());

        var requiredOnly = csv("hanzi,pinyin,meaning_vi\n跑,pǎo,chạy\n");
        var requiredPreview = imports.preview(requiredOnly);
        assertEquals(0, requiredPreview.invalidCount());
        assertEquals(1, imports.importFile(requiredOnly, requiredPreview.importId()).importedCount());
        assertEquals(1, jdbc.sql("""
                SELECT COUNT(*) FROM vocabulary WHERE hanzi = ? AND level_id IS NULL AND part_of_speech IS NULL
                """).param("跑").query(Integer.class).single());
    }

    @Test
    void flagsInvalidRowsAndDoesNotImportTheValidRowsFromTheSameFile() throws Exception {
        var file = csv("hanzi,pinyin,meaning_vi,level_id,status\n苹果,píng guǒ,táo,2,PUBLISHED\n坏,huài,hỏng,99,UNKNOWN\n");
        var preview = imports.preview(file);
        assertEquals(1, preview.invalidCount());
        assertEquals("HSK2", preview.rows().getFirst().level());
        assertEquals(2, preview.rows().getLast().errors().size());
        assertThrows(VocabularyCsv.InvalidFile.class, () -> imports.importFile(file, preview.importId()));
        assertEquals(0, countWord("苹果"));
        assertTrue(store.receipt(preview.importId()).isEmpty());
    }

    @Test
    @Transactional
    void listsNewestFirstAndEditsOnlyClassificationIncludingNullLevel() throws Exception {
        var rows = new StringBuilder("hanzi,pinyin,meaning_vi,level,part_of_speech,status\n");
        for (int index = 0; index <= 20; index++) {
            rows.append("词条").append(index).append(",cítiáo,mục từ,HSK1,Danh từ,PUBLISHED\n");
        }
        var file = csv(rows.toString());
        var preview = imports.preview(file);
        assertEquals(21, imports.importFile(file, preview.importId()).importedCount());

        var firstPage = vocabulary.list(1);
        assertEquals(20, firstPage.items().size());
        var word = firstPage.items().getFirst();
        assertEquals("词条20", word.hanzi());
        assertEquals("词条0", vocabulary.list(2).items().getFirst().hanzi());

        long id = Long.parseLong(word.id());
        vocabulary.updateClassification(id, new VocabularyController.Classification("  Động từ  ", (short) 2));
        var edited = vocabulary.list(1).items().getFirst();
        assertEquals("HSK2", edited.levelCode());
        assertEquals("Động từ", edited.partOfSpeech());

        var invalid = assertThrows(ResponseStatusException.class, () -> vocabulary.updateClassification(id,
                new VocabularyController.Classification("Tính từ", (short) 99)));
        assertEquals(HttpStatus.BAD_REQUEST, invalid.getStatusCode());

        vocabulary.updateClassification(id, new VocabularyController.Classification("Động từ", null));
        assertEquals(new VocabularyStore.Word(word.id(), word.hanzi(), word.pinyin(), word.meaningVi(),
                "Động từ", null, null, word.status()), vocabulary.list(1).items().getFirst());
    }

    @Test
    void rollsBackBothTheRowsAndTheReceiptIfTheDatabaseRejectsTheBatch() {
        var id = UUID.randomUUID();
        var rows = List.of(
                new VocabularyCsv.Row(2, "书", "shū", "sách", null, "HSK1", (short) 1, "DRAFT", List.of()),
                new VocabularyCsv.Row(3, "笔", "bǐ", "bút", null, "HSK1", (short) 1, "UNKNOWN", List.of()));

        assertThrows(DataIntegrityViolationException.class, () -> store.insert(id, "hash", rows));
        assertEquals(0, countWord("书"));
        assertTrue(store.receipt(id).isEmpty());
    }

    private int countWord(String hanzi) {
        return jdbc.sql("SELECT COUNT(*) FROM vocabulary WHERE hanzi = ?").param(hanzi).query(Integer.class).single();
    }

    private static MockMultipartFile csv(String text) {
        return new MockMultipartFile("file", "vocabulary.csv", "text/csv", text.getBytes(StandardCharsets.UTF_8));
    }
}
