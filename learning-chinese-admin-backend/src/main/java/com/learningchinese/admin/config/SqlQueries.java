package com.learningchinese.admin.config;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

import org.springframework.core.io.ClassPathResource;

public final class SqlQueries {

    private static final String QUERY_DIRECTORY = "db/queries/";
    private static final ConcurrentMap<String, String> CACHE = new ConcurrentHashMap<>();

    private SqlQueries() { }

    public static String readSql(String path) {
        return CACHE.computeIfAbsent(path, SqlQueries::readResource);
    }

    private static String readResource(String path) {
        String resourcePath = QUERY_DIRECTORY + path;
        try {
            return new ClassPathResource(resourcePath).getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new UncheckedIOException("Could not read SQL resource " + resourcePath, exception);
        }
    }
}
