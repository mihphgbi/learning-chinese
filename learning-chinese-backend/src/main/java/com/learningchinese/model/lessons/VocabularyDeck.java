package com.learningchinese.model.lessons;

import java.util.List;

public record VocabularyDeck(String levelCode, String lessonTitle, List<Word> words) {

    public record Word(String id, String hanzi, String pinyin, String meaningVi, String partOfSpeech, Example example) { }

    public record Example(String textZh, String translationVi) { }
}
