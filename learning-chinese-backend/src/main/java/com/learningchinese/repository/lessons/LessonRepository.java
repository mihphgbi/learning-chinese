package com.learningchinese.repository.lessons;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import com.learningchinese.config.SqlQueries;
import com.learningchinese.model.lessons.LessonCatalog.Lesson;
import com.learningchinese.model.lessons.VocabularyDeck;
import com.learningchinese.model.lessons.VocabularyDeck.Example;
import com.learningchinese.model.lessons.VocabularyDeck.Word;
import com.learningchinese.model.user.UserLevel;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class LessonRepository {

    private final JdbcClient jdbc;

    LessonRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<Lesson> listLessons(int levelId) {
        return jdbc.sql(SqlQueries.readSql("lessons/list-learner-lessons.sql"))
                .param("levelId", levelId)
                .query((row, index) -> new Lesson(row.getString("lesson_id"), row.getString("lesson_title")))
                .list();
    }

    public Optional<VocabularyDeck> findDeck(UserLevel level, long lessonId) {
        return jdbc.sql(SqlQueries.readSql("lessons/list-learner-vocabulary.sql"))
                .param("levelId", level.id())
                .param("lessonId", lessonId)
                .query(rows -> {
                    return readDeck(rows, level.code());
                });
    }

    private static Optional<VocabularyDeck> readDeck(ResultSet rows, String levelCode) throws SQLException {
        if (!rows.next()) {
            return Optional.empty();
        }

        String lessonTitle = rows.getString("lesson_title");
        List<Word> words = new ArrayList<>();
        do {
            String id = rows.getString("id");
            if (id != null) {
                String exampleZh = rows.getString("example_zh");
                Example example = exampleZh == null ? null : new Example(exampleZh, rows.getString("example_vi"));
                words.add(new Word(id, rows.getString("hanzi"), rows.getString("pinyin"),
                        rows.getString("meaning_vi"), rows.getString("part_of_speech"), example));
            }
        } while (rows.next());

        return Optional.of(new VocabularyDeck(levelCode, lessonTitle, words));
    }
}
