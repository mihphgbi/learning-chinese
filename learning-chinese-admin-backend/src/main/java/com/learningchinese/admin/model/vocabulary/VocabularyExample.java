package com.learningchinese.admin.model.vocabulary;

import java.nio.charset.StandardCharsets;

public record VocabularyExample(String textZh, String translationVi) {

    public VocabularyExample {
        textZh = textZh == null ? "" : textZh.strip();
        translationVi = translationVi == null ? "" : translationVi.strip();
    }

    public boolean isEmpty() {
        return textZh.isEmpty() && translationVi.isEmpty();
    }

    public String validationError() {
        if (textZh.isEmpty()) {
            return "Hãy nhập câu ví dụ tiếng Trung.";
        }
        if (textZh.getBytes(StandardCharsets.UTF_8).length > 65535
                || translationVi.getBytes(StandardCharsets.UTF_8).length > 65535) {
            return "Mỗi trường câu ví dụ tối đa 65.535 byte UTF-8.";
        }
        return null;
    }
}
