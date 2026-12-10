FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

COPY learning-chinese-admin-backend/gradlew learning-chinese-admin-backend/build.gradle learning-chinese-admin-backend/settings.gradle learning-chinese-admin-backend/
COPY learning-chinese-admin-backend/gradle learning-chinese-admin-backend/gradle
COPY learning-chinese-admin-backend/src/main learning-chinese-admin-backend/src/main
COPY database/queries/admin database/queries/admin
COPY database/queries/auth/list-user-levels.sql database/queries/auth/

WORKDIR /workspace/learning-chinese-admin-backend
RUN sh ./gradlew --no-daemon bootJar

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /workspace/learning-chinese-admin-backend/build/libs/*.jar app.jar
USER 10001:10001
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
