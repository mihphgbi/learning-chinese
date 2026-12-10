package com.learningchinese.admin.vocabulary;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Types;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class VocabularyImportStore {

    private final JdbcClient jdbc;
    private final String findReceipt;
    private final String insertReceipt;
    private final String insertVocabulary;

    VocabularyImportStore(JdbcClient jdbc,
            @Value("classpath:db/queries/admin/find-vocabulary-import.sql") Resource findReceipt,
            @Value("classpath:db/queries/admin/insert-vocabulary-import.sql") Resource insertReceipt,
            @Value("classpath:db/queries/admin/insert-vocabulary.sql") Resource insertVocabulary) throws IOException {
        this.jdbc = jdbc;
        this.findReceipt = findReceipt.getContentAsString(StandardCharsets.UTF_8);
        this.insertReceipt = insertReceipt.getContentAsString(StandardCharsets.UTF_8);
        this.insertVocabulary = insertVocabulary.getContentAsString(StandardCharsets.UTF_8);
    }

    Optional<Receipt> receipt(UUID id) {
        return jdbc.sql(findReceipt).param(id.toString())
                .query((row, index) -> new Receipt(row.getString("content_sha256"), row.getInt("imported_count"))).optional();
    }

    @Transactional
    public void insert(UUID id, String hash, List<VocabularyCsv.Row> rows) {
        jdbc.sql(insertReceipt).params(id.toString(), hash, rows.size()).update();
        var batch = jdbc.sql(insertVocabulary).batch();
        for (var row : rows) {
            batch.entry(entry -> entry.param(1, row.hanzi())
                    .param(2, row.pinyin())
                    .param(3, row.meaningVi())
                    .param(4, row.partOfSpeech(), Types.VARCHAR)
                    .param(5, row.levelId(), Types.SMALLINT)
                    .param(6, row.status()));
        }
        batch.update();
    }

    record Receipt(String hash, int count) { }
}
