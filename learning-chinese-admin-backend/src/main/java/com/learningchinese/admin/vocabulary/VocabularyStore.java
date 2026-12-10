package com.learningchinese.admin.vocabulary;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Types;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class VocabularyStore {

    private final JdbcClient jdbc;
    private final String listVocabulary;
    private final String countVocabulary;
    private final String existsVocabulary;
    private final String updateClassification;
    private final String listLevels;

    VocabularyStore(JdbcClient jdbc,
            @Value("classpath:db/queries/admin/list-vocabulary.sql") Resource listVocabulary,
            @Value("classpath:db/queries/admin/count-vocabulary.sql") Resource countVocabulary,
            @Value("classpath:db/queries/admin/exists-vocabulary.sql") Resource existsVocabulary,
            @Value("classpath:db/queries/admin/update-vocabulary-classification.sql") Resource updateClassification,
            @Value("classpath:db/queries/auth/list-user-levels.sql") Resource listLevels) throws IOException {
        this.jdbc = jdbc;
        this.listVocabulary = listVocabulary.getContentAsString(StandardCharsets.UTF_8);
        this.countVocabulary = countVocabulary.getContentAsString(StandardCharsets.UTF_8);
        this.existsVocabulary = existsVocabulary.getContentAsString(StandardCharsets.UTF_8);
        this.updateClassification = updateClassification.getContentAsString(StandardCharsets.UTF_8);
        this.listLevels = listLevels.getContentAsString(StandardCharsets.UTF_8);
    }

    List<Word> list(int limit, long offset) {
        return jdbc.sql(listVocabulary).params(limit, offset).query((row, index) -> new Word(
                row.getString("id"), row.getString("hanzi"), row.getString("pinyin"), row.getString("meaning_vi"),
                row.getString("part_of_speech"), row.getObject("level_id", Short.class), row.getString("level_code"),
                row.getString("status"))).list();
    }

    long count() {
        return jdbc.sql(countVocabulary).query(Long.class).single();
    }

    List<VocabularyLevel> levels() {
        return jdbc.sql(listLevels).query((row, index) -> new VocabularyLevel(row.getShort("id"), row.getString("code"))).list();
    }

    boolean updateClassification(long id, String partOfSpeech, Short levelId) {
        int updated = jdbc.sql(updateClassification)
                .param(1, partOfSpeech, Types.VARCHAR)
                .param(2, levelId, Types.SMALLINT)
                .param(3, id)
                .update();
        return updated > 0 || jdbc.sql(existsVocabulary).param(id).query(Boolean.class).single();
    }

    record Word(String id, String hanzi, String pinyin, String meaningVi, String partOfSpeech,
            Short levelId, String levelCode, String status) { }
}
