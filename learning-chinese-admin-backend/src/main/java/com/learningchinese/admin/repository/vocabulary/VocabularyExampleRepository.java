package com.learningchinese.admin.repository.vocabulary;

import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
class VocabularyExampleRepository {

    private final JdbcClient jdbc;

    VocabularyExampleRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    long insert(VocabularyExample example) {
        var key = new GeneratedKeyHolder();
        jdbc.sql(SqlQueries.readSql("admin/insert-vocabulary-example.sql"))
                .params(example.textZh(), example.translationVi())
                .update(key, "id");
        return key.getKey().longValue();
    }

    void save(long wordId, VocabularyExample example) {
        var exampleId = jdbc.sql(SqlQueries.readSql("admin/find-vocabulary-example-id.sql"))
                .param(wordId)
                .query(Long.class)
                .optional();
        if (exampleId.isPresent()) {
            jdbc.sql(SqlQueries.readSql("admin/update-vocabulary-example.sql"))
                    .params(example.textZh(), example.translationVi(), exampleId.get())
                    .update();
        } else {
            jdbc.sql(SqlQueries.readSql("admin/set-vocabulary-example.sql"))
                    .params(insert(example), wordId)
                    .update();
        }
    }
}
