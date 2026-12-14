package com.learningchinese.admin.controller.vocabulary;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import com.learningchinese.admin.dto.vocabulary.UpdateClassificationRequest;
import com.learningchinese.admin.dto.vocabulary.UpdateWordRequest;
import com.learningchinese.admin.exception.InvalidVocabularyFileException;
import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.model.vocabulary.VocabularyImportRow;
import com.learningchinese.admin.repository.vocabulary.VocabularyImportRepository;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository;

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

    @Autowired VocabularyImportController vocabularyImportController;
    @Autowired VocabularyImportRepository vocabularyImportRepository;
    @Autowired VocabularyController vocabularyController;
    @Autowired JdbcClient jdbc;

    @Test
    void previewsUtf8AndImportsTheSameRequestOnlyOnce() throws Exception {
        var file = csv("\uFEFFhanzi,pinyin,meaning_vi,level,example_zh,example_vi\r\n"
                + "你好,nǐ hǎo,\"xin chào, chào bạn\n\"\"chào\"\"\",hsk1,你好，我叫小明。,\"Xin chào, tôi tên là Tiểu Minh.\"\r\n");
        var example = new VocabularyExample("你好，我叫小明。", "Xin chào, tôi tên là Tiểu Minh.");
        var preview = vocabularyImportController.preview(file);
        var row = preview.rows().getFirst();
        assertEquals(0, preview.invalidCount());
        assertEquals(2, row.line());
        assertEquals("xin chào, chào bạn\n\"chào\"", row.meaningVi());
        assertEquals("HSK1", row.level());
        assertEquals("PUBLISHED", row.status());
        assertEquals(example, row.example());
        assertEquals(0, countWord("你好"));

        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = workers.submit(() -> vocabularyImportController.importFile(file, preview.importId()));
            var retry = workers.submit(() -> vocabularyImportController.importFile(file, preview.importId()));
            assertEquals(1, first.get(10, TimeUnit.SECONDS).importedCount());
            assertEquals(1, retry.get(10, TimeUnit.SECONDS).importedCount());
        }
        assertEquals(1, countWord("你好"));
        var word = vocabularyController.list(1).items().stream().filter(item -> item.hanzi().equals("你好")).findFirst().orElseThrow();
        assertEquals("HSK1", word.levelCode());
        assertEquals("PUBLISHED", word.status());
        assertEquals(example, word.example());
        assertEquals(1, jdbc.sql("SELECT COUNT(*) FROM sentences WHERE text_zh = ? AND status = 'PUBLISHED'")
                .param(example.textZh()).query(Integer.class).single());
        assertThrows(InvalidVocabularyFileException.class, () -> vocabularyImportController.importFile(csv("different"), preview.importId()));
    }

    @Test
    void importsPartOfSpeechAndPublishesRowsFromOlderTemplates() throws Exception {
        var withPartOfSpeech = csv("hanzi,pinyin,meaning_vi,part_of_speech,level_id,status\n学习,xuéxí,học tập,Động từ,,DRAFT\n");
        var preview = vocabularyImportController.preview(withPartOfSpeech);
        var row = preview.rows().getFirst();
        assertEquals(0, preview.invalidCount());
        assertEquals("Động từ", row.partOfSpeech());
        assertNull(row.levelId());
        assertEquals("PUBLISHED", row.status());
        assertEquals(1, vocabularyImportController.importFile(withPartOfSpeech, preview.importId()).importedCount());
        assertEquals("Động từ", jdbc.sql("""
                SELECT part_of_speech FROM vocabulary
                WHERE hanzi = ? AND level_id IS NULL AND status = 'PUBLISHED'
                """).param("学习").query(String.class).single());

        var requiredOnly = csv("hanzi,pinyin,meaning_vi\n跑,pǎo,chạy\n");
        var requiredPreview = vocabularyImportController.preview(requiredOnly);
        assertEquals(0, requiredPreview.invalidCount());
        assertEquals(1, vocabularyImportController.importFile(requiredOnly, requiredPreview.importId()).importedCount());
        assertEquals(1, jdbc.sql("""
                SELECT COUNT(*) FROM vocabulary WHERE hanzi = ? AND level_id IS NULL AND part_of_speech IS NULL
                """).param("跑").query(Integer.class).single());
    }

    @Test
    void flagsInvalidRowsAndDoesNotImportTheValidRowsFromTheSameFile() throws Exception {
        var file = csv("hanzi,pinyin,meaning_vi,level_id,example_zh,example_vi\n"
                + "苹果,píng guǒ,táo,2,我吃苹果。,\n坏,,hỏng,99,,Táo hỏng rồi.\n");
        var preview = vocabularyImportController.preview(file);
        assertEquals(1, preview.invalidCount());
        assertEquals("HSK2", preview.rows().getFirst().level());
        assertEquals(new VocabularyExample("我吃苹果。", ""), preview.rows().getFirst().example());
        assertEquals(3, preview.rows().getLast().errors().size());
        assertTrue(preview.rows().getLast().errors().contains("Hãy nhập câu ví dụ tiếng Trung."));
        assertThrows(InvalidVocabularyFileException.class, () -> vocabularyImportController.importFile(file, preview.importId()));
        assertEquals(0, countWord("苹果"));
        assertTrue(vocabularyImportRepository.receipt(preview.importId()).isEmpty());
    }

    @Test
    @Transactional
    void importsLessonsWithTheSameTitleIntoTheirOwnLevels() throws Exception {
        vocabularyController.createLesson((short) 1, "Gia đình, bạn bè");
        vocabularyController.createLesson((short) 2, "Gia đình, bạn bè");
        var lessons = vocabularyController.list(1).lessons();
        var file = csv("""
                hanzi,pinyin,meaning_vi,level_id,lesson
                妈妈,māma,mẹ,1,"Gia đình, bạn bè"
                姐姐,jiějie,chị gái,2," Gia đình, bạn bè "
                """);
        var preview = vocabularyImportController.preview(file);
        assertEquals(0, preview.invalidCount());
        assertEquals(Long.valueOf(lessons.getFirst().id()), preview.rows().getFirst().lessonId());
        assertEquals(Long.valueOf(lessons.getLast().id()), preview.rows().getLast().lessonId());

        assertEquals(2, vocabularyImportController.importFile(file, preview.importId()).importedCount());
        var words = vocabularyController.list(1).items();
        assertEquals(lessons.getLast().id(), words.getFirst().lessonId());
        assertEquals(lessons.getFirst().id(), words.get(1).lessonId());
    }

    @Test
    @Transactional
    void rejectsTheWholeImportWhenALessonHasNoMatchingLevel() throws Exception {
        vocabularyController.createLesson((short) 1, "Gặp mặt");
        var file = csv("""
                hanzi,pinyin,meaning_vi,level,lesson
                见面,jiànmiàn,gặp mặt,HSK1,Gặp mặt
                见到,jiàndào,gặp được,HSK2,Gặp mặt
                遇到,yùdào,gặp phải,,Gặp mặt
                """);
        var preview = vocabularyImportController.preview(file);
        assertEquals(2, preview.invalidCount());
        assertTrue(preview.rows().get(1).errors().getFirst().contains("Không tìm thấy bài khóa trong HSK2"));
        assertTrue(preview.rows().get(2).errors().contains("Hãy nhập cấp độ HSK khi điền bài khóa."));
        assertThrows(InvalidVocabularyFileException.class, () -> vocabularyImportController.importFile(file, preview.importId()));
        assertEquals(0, countWord("见面"));
        assertTrue(vocabularyImportRepository.receipt(preview.importId()).isEmpty());
    }

    @Test
    @Transactional
    void listsNewestFirstAndEditsOnlyClassificationIncludingNullLevel() throws Exception {
        var rows = new StringBuilder("hanzi,pinyin,meaning_vi,level,part_of_speech,status\n");
        for (int index = 0; index <= 20; index++) {
            rows.append("词条").append(index).append(",cítiáo,mục từ,HSK1,Danh từ,PUBLISHED\n");
        }
        var file = csv(rows.toString());
        var preview = vocabularyImportController.preview(file);
        assertEquals(21, vocabularyImportController.importFile(file, preview.importId()).importedCount());

        var firstPage = vocabularyController.list(1);
        assertEquals(20, firstPage.items().size());
        var word = firstPage.items().getFirst();
        assertEquals("词条20", word.hanzi());
        assertEquals("词条0", vocabularyController.list(2).items().getFirst().hanzi());

        long id = Long.parseLong(word.id());
        vocabularyController.updateClassification(id, new UpdateClassificationRequest("  Động từ  ", (short) 2));
        var edited = vocabularyController.list(1).items().getFirst();
        assertEquals("HSK2", edited.levelCode());
        assertEquals("Động từ", edited.partOfSpeech());

        var invalid = assertThrows(ResponseStatusException.class, () -> vocabularyController.updateClassification(id,
                new UpdateClassificationRequest("Tính từ", (short) 99)));
        assertEquals(HttpStatus.BAD_REQUEST, invalid.getStatusCode());

        vocabularyController.updateClassification(id, new UpdateClassificationRequest("Động từ", null));
        assertEquals(new VocabularyRepository.Word(word.id(), word.hanzi(), word.pinyin(), word.meaningVi(),
                "Động từ", null, null, word.status(), null, null, null), vocabularyController.list(1).items().getFirst());
    }

    @Test
    @Transactional
    void editsAWordWithAnExistingSharedExampleIndependently() throws Exception {
        var file = csv("hanzi,pinyin,meaning_vi\n老师,lǎoshī,giáo viên\n学生,xuéshēng,học sinh\n");
        vocabularyImportController.importFile(file, vocabularyImportController.preview(file).importId());
        var newestWords = vocabularyController.list(1).items();
        long student = Long.parseLong(newestWords.get(0).id());
        long teacher = Long.parseLong(newestWords.get(1).id());
        var original = new VocabularyExample("学生问老师。", "Học sinh hỏi giáo viên.");
        jdbc.sql("INSERT INTO sentences (text_zh, translation_vi, status) VALUES (?, ?, 'PUBLISHED')")
                .params(original.textZh(), original.translationVi()).update();
        long sentence = jdbc.sql("SELECT id FROM sentences WHERE text_zh = ?")
                .param(original.textZh()).query(Long.class).single();
        jdbc.sql("INSERT INTO sentence_vocabulary (sentence_id, vocabulary_id, start_index, end_index) VALUES (?, ?, ?, ?)")
                .params(sentence, student, 0, 2).update();
        jdbc.sql("INSERT INTO sentence_vocabulary (sentence_id, vocabulary_id, start_index, end_index) VALUES (?, ?, ?, ?)")
                .params(sentence, teacher, 3, 5).update();
        assertEquals(original, vocabularyController.list(1).items().getFirst().example());

        var edited = new VocabularyExample("老师在学校。", "Giáo viên ở trường.");
        vocabularyController.updateWord(teacher, new UpdateWordRequest("Danh từ", (short) 1, edited, null));
        var words = vocabularyController.list(1).items();
        assertEquals(original, words.get(0).example());
        assertEquals(edited, words.get(1).example());
        assertEquals("HSK1", words.get(1).levelCode());
    }

    @Test
    @Transactional
    void assignsLessonsOnlyWithinTheWordsLevelAndPreservesLegacyEdits() throws Exception {
        vocabularyController.createLesson((short) 1, "  Chào hỏi  ");
        var lesson = vocabularyController.list(1).lessons().getFirst();
        assertEquals("Chào hỏi", lesson.title());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> vocabularyController.createLesson((short) 1, "Chào hỏi")).getStatusCode());
        var file = csv("hanzi,pinyin,meaning_vi\n早,zǎo,chào buổi sáng\n");
        vocabularyImportController.importFile(file, vocabularyImportController.preview(file).importId());
        long id = Long.parseLong(vocabularyController.list(1).items().getFirst().id());
        var assignment = new VocabularyRepository.LessonAssignment(Long.valueOf(lesson.id()));
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class, () ->
                vocabularyController.updateWord(id, new UpdateWordRequest(null, (short) 2, null, assignment))).getStatusCode());
        assertNull(vocabularyController.list(1).items().getFirst().levelId());

        vocabularyController.updateWord(id, new UpdateWordRequest(null, (short) 1, null, assignment));
        vocabularyController.updateClassification(id, new UpdateClassificationRequest("Cụm từ", (short) 1));
        assertEquals(lesson.id(), vocabularyController.list(1).items().getFirst().lessonId());

        vocabularyController.updateClassification(id, new UpdateClassificationRequest("Cụm từ", (short) 2));
        assertNull(vocabularyController.list(1).items().getFirst().lessonId());
    }

    @Test
    void rollsBackBothTheRowsAndTheReceiptIfTheDatabaseRejectsTheBatch() {
        var id = UUID.randomUUID();
        var example = new VocabularyExample("我读书。", "Tôi đọc sách.");
        var rows = List.of(
                new VocabularyImportRow(2, "书", "shū", "sách", null, "HSK1", (short) 1, null, null, "DRAFT", example, List.of()),
                new VocabularyImportRow(3, "笔", "bǐ", "bút", null, "HSK1", (short) 1, null, null, "UNKNOWN", null, List.of()));

        assertThrows(DataIntegrityViolationException.class, () -> vocabularyImportRepository.insert(id, "hash", rows));
        assertEquals(0, countWord("书"));
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM sentences WHERE text_zh = ?")
                .param(example.textZh()).query(Integer.class).single());
        assertTrue(vocabularyImportRepository.receipt(id).isEmpty());
    }

    private int countWord(String hanzi) {
        return jdbc.sql("SELECT COUNT(*) FROM vocabulary WHERE hanzi = ?").param(hanzi).query(Integer.class).single();
    }

    private static MockMultipartFile csv(String text) {
        return new MockMultipartFile("file", "vocabulary.csv", "text/csv", text.getBytes(StandardCharsets.UTF_8));
    }
}
