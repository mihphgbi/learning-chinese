package com.learningchinese.admin.dto.vocabulary;

import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository.LessonAssignment;

public record UpdateWordRequest(
        String partOfSpeech,
        Short levelId,
        VocabularyExample example,
        LessonAssignment lesson) { }
