package com.learningchinese.integration.practice.ai;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ai")
record AiProperties(
        String provider,
        Duration timeout,
        Gemini gemini,
        Ollama ollama) {

    AiProperties {
        provider = provider == null ? "none" : provider.trim();
        timeout = timeout == null ? Duration.ofSeconds(15) : timeout;
        gemini = gemini == null ? new Gemini("", "gemini-2.5-flash", "https://generativelanguage.googleapis.com") : gemini;
        ollama = ollama == null ? new Ollama("http://127.0.0.1:11434", "qwen2.5:3b") : ollama;
    }

    record Gemini(String apiKey, String model, String baseUrl) {
        Gemini {
            apiKey = apiKey == null ? "" : apiKey.trim();
            model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();
            baseUrl = (baseUrl == null || baseUrl.isBlank())
                    ? "https://generativelanguage.googleapis.com"
                    : baseUrl.trim().replaceFirst("/$", "");
        }
    }

    record Ollama(String baseUrl, String model) {
        Ollama {
            baseUrl = (baseUrl == null || baseUrl.isBlank())
                    ? "http://127.0.0.1:11434"
                    : baseUrl.trim().replaceFirst("/$", "");
            model = (model == null || model.isBlank()) ? "qwen2.5:3b" : model.trim();
        }
    }
}
