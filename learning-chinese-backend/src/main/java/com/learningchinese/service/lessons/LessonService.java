package com.learningchinese.service.lessons;

import com.learningchinese.model.lessons.LessonCatalog;
import com.learningchinese.model.lessons.VocabularyDeck;
import com.learningchinese.model.user.UserLevel;
import com.learningchinese.repository.lessons.LessonRepository;
import com.learningchinese.service.user.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LessonService {

    private final LessonRepository lessonRepository;

    private final UserService users;

    LessonService(LessonRepository lessonRepository, UserService users) {
        this.lessonRepository = lessonRepository;
        this.users = users;
    }

    public LessonCatalog getCatalog(String userId) {
        var level = users.getProfile(userId).level();
        requireLevel(level);
        return new LessonCatalog(level.code(), lessonRepository.listLessons(level.id()));
    }

    public VocabularyDeck getVocabulary(String userId, long lessonId) {
        var level = users.getProfile(userId).level();
        requireLevel(level);
        return lessonRepository.findDeck(level, lessonId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private static void requireLevel(UserLevel level) {
        if (level == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
    }
}
