import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Properties;

import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.session.data.redis.RedisIndexedSessionRepository;
import org.springframework.session.data.redis.RedisIndexedSessionRepository.RedisSession;

class CopyLearnerSessions {

    public static void main(String[] args) throws IOException {
        var properties = new Properties();
        try (var input = CopyLearnerSessions.class.getResourceAsStream("/application.properties")) {
            properties.load(input);
        }

        int port = Integer.parseInt(System.getenv().getOrDefault("REDIS_PORT", "6379"));
        var connectionFactory = new LettuceConnectionFactory("127.0.0.1", port);
        connectionFactory.afterPropertiesSet();
        try (var input = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8))) {
            var serializer = RedisSerializer.java();
            var redis = new RedisTemplate<String, Object>();
            redis.setConnectionFactory(connectionFactory);
            redis.setDefaultSerializer(serializer);
            redis.setKeySerializer(RedisSerializer.string());
            redis.setHashKeySerializer(RedisSerializer.string());
            redis.afterPropertiesSet();

            var sessions = new RedisIndexedSessionRepository(redis);
            sessions.setRedisKeyNamespace(properties.getProperty("spring.session.data.redis.namespace"));
            int copied = copy(input, sessions, serializer);
            System.out.println("Learner sessions copied: " + copied);
        } finally {
            connectionFactory.destroy();
        }
    }

    private static int copy(BufferedReader input, RedisIndexedSessionRepository sessions,
            RedisSerializer<Object> serializer) throws IOException {
        var hex = HexFormat.of();
        RedisSession current = null;
        int copied = 0;
        String line;
        while ((line = input.readLine()) != null) {
            var fields = line.split("\t", -1);
            if (fields.length != 5) {
                throw new IOException("Expected five tab-separated columns from the session export.");
            }
            String id = fields[0];
            if (current == null || !id.equals(current.getId())) {
                copied += saveIfActive(current, sessions);
                sessions.setSessionIdGenerator(() -> id);
                current = sessions.createSession();
                current.setLastAccessedTime(Instant.ofEpochMilli(Long.parseLong(fields[1])));
                current.setMaxInactiveInterval(Duration.ofSeconds(Integer.parseInt(fields[2])));
            }
            if (!"NULL".equals(fields[3])) {
                String name = new String(hex.parseHex(fields[3]), StandardCharsets.UTF_8);
                current.setAttribute(name, serializer.deserialize(hex.parseHex(fields[4])));
            }
        }
        return copied + saveIfActive(current, sessions);
    }

    private static int saveIfActive(RedisSession session, RedisIndexedSessionRepository sessions) {
        if (session == null || session.isExpired() || sessions.findById(session.getId()) != null) {
            return 0;
        }
        sessions.save(session);
        return 1;
    }
}
