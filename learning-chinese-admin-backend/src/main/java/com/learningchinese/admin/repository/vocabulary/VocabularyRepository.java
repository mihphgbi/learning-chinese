package com.learningchinese.admin.repository.vocabulary;

import java.sql.Types;
import java.util.List;

import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.model.vocabulary.VocabularyLevel;
import com.learningchinese.admin.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class VocabularyRepository {

    private final JdbcClient jdbc;
    private final VocabularyExampleRepository vocabularyExampleRepository;

    VocabularyRepository(JdbcClient jdbc, VocabularyExampleRepository vocabularyExampleRepository) {
        this.jdbc = jdbc;
        this.vocabularyExampleRepository = vocabularyExampleRepository;
    }

    public List<Word> list(int limit, long offset) {
        return jdbc.sql(SqlQueries.readSql("admin/list-vocabulary.sql"))
                .params(limit, offset)
                .query((row, index) -> {
                    String exampleZh = row.getString("example_zh");
                    var example = exampleZh == null ? null : new VocabularyExample(exampleZh, row.getString("example_vi"));
                    return new Word(row.getString("id"), row.getString("hanzi"), row.getString("pinyin"), row.getString("meaning_vi"),
                            row.getString("part_of_speech"), row.getObject("level_id", Short.class), row.getString("level_code"),
                            row.getString("status"), example, row.getString("lesson_id"), row.getString("lesson_title"));
                })
                .list();
    }

    public long count() {
        return jdbc.sql(SqlQueries.readSql("admin/count-vocabulary.sql")).query(Long.class).single();
    }

    public List<VocabularyLevel> levels() {
        return jdbc.sql(SqlQueries.readSql("admin/list-user-levels.sql"))
                .query((row, index) -> new VocabularyLevel(row.getShort("id"), row.getString("code")))
                .list();
    }

    public List<Lesson> lessons() {
        return jdbc.sql(SqlQueries.readSql("admin/list-lessons.sql"))
                .query((row, index) -> new Lesson(row.getString("id"), row.getShort("level_id"), row.getString("title")))
                .list();
    }

    public void createLesson(short levelId, String title) {
        jdbc.sql(SqlQueries.readSql("admin/insert-lesson.sql")).params(levelId, title).update();
    }

    @Transactional
    public boolean update(long id, String partOfSpeech, Short levelId, LessonAssignment assignment, VocabularyExample example) {
        jdbc.sql(SqlQueries.readSql("admin/delete-vocabulary-lessons-outside-level.sql"))
                .param("id", id)
                .param("levelId", levelId, Types.SMALLINT)
                .update();
        int updated = jdbc.sql(SqlQueries.readSql("admin/update-vocabulary-classification.sql"))
                .param("changeLesson", assignment != null)
                .param("lessonId", assignment == null ? null : assignment.id(), Types.BIGINT)
                .param("partOfSpeech", partOfSpeech, Types.VARCHAR)
                .param("levelId", levelId, Types.SMALLINT)
                .param("id", id)
                .update();
        if (updated == 0 && !jdbc.sql(SqlQueries.readSql("admin/exists-vocabulary.sql"))
                .param(id).query(Boolean.class).single()) {
            return false;
        }
        if (example != null) vocabularyExampleRepository.save(id, example);
        return true;
    }

    public record Lesson(String id, short levelId, String title) { }

    // A missing assignment preserves the current lesson when the level stays the same.
    public record LessonAssignment(Long id) { }

    public record Word(String id, String hanzi, String pinyin, String meaningVi, String partOfSpeech,
            Short levelId, String levelCode, String status, VocabularyExample example, String lessonId, String lessonTitle) { }
}
