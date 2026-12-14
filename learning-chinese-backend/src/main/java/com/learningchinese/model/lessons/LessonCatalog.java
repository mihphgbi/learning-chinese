package com.learningchinese.model.lessons;

import java.util.List;

public record LessonCatalog(String levelCode, List<Lesson> lessons) {

    public record Lesson(String id, String title) { }
}
