package com.learningchinese.admin.model.vocabulary;

import java.util.List;

public record VocabularyImportRow(long line, String hanzi, String pinyin, String meaningVi,
        String partOfSpeech, String level, Short levelId, String lesson, Long lessonId, String status,
        VocabularyExample example, List<String> errors) { }
