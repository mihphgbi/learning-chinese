package com.learningchinese.admin.repository.vocabulary;

import java.sql.Types;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.learningchinese.admin.model.vocabulary.VocabularyImportRow;
import com.learningchinese.admin.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class VocabularyImportRepository {

    private final JdbcClient jdbc;
    private final VocabularyExampleRepository vocabularyExampleRepository;

    VocabularyImportRepository(JdbcClient jdbc, VocabularyExampleRepository vocabularyExampleRepository) {
        this.jdbc = jdbc;
        this.vocabularyExampleRepository = vocabularyExampleRepository;
    }

    public Optional<Receipt> receipt(UUID id) {
        return jdbc.sql(SqlQueries.readSql("admin/find-vocabulary-import.sql"))
                .param(id.toString())
                .query((row, index) -> new Receipt(row.getString("content_sha256"), row.getInt("imported_count")))
                .optional();
    }

    @Transactional
    public void insert(UUID id, String hash, List<VocabularyImportRow> rows) {
        jdbc.sql(SqlQueries.readSql("admin/insert-vocabulary-import.sql"))
                .params(id.toString(), hash, rows.size())
                .update();
        var batch = jdbc.sql(SqlQueries.readSql("admin/insert-vocabulary.sql")).batch();
        for (var row : rows) {
            Long exampleId = row.example() == null ? null : vocabularyExampleRepository.insert(row.example());
            batch.entry(entry -> entry.param(1, row.hanzi())
                    .param(2, row.pinyin())
                    .param(3, row.meaningVi())
                    .param(4, row.partOfSpeech(), Types.VARCHAR)
                    .param(5, row.levelId(), Types.SMALLINT)
                    .param(6, row.status())
                    .param(7, exampleId, Types.BIGINT)
                    .param(8, row.lessonId(), Types.BIGINT));
        }
        batch.update();
    }

    public record Receipt(String hash, int count) { }
}
