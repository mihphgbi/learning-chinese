package com.learningchinese;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LearningChineseApplication {

    public static void main(String[] args) {
        SpringApplication.run(LearningChineseApplication.class, args);
    }
}
