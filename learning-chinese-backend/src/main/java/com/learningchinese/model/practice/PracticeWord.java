package com.learningchinese.model.practice;

public record PracticeWord(
        long id,
        String hanzi,
        String pinyin,
        String meaningVi,
        String partOfSpeech,
        String exampleZh,
        String exampleVi) { }
