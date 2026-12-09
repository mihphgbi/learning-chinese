FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

COPY learning-chinese-backend/gradlew learning-chinese-backend/build.gradle learning-chinese-backend/settings.gradle learning-chinese-backend/
COPY learning-chinese-backend/gradle learning-chinese-backend/gradle
COPY learning-chinese-backend/src/main learning-chinese-backend/src/main
COPY database/migration database/migration
COPY database/queries database/queries

WORKDIR /workspace/learning-chinese-backend
RUN sh ./gradlew --no-daemon bootJar

FROM build AS development
# Keep the container available for the next save if compilation or startup fails.
CMD ["sh", "-c", "sh ./gradlew --no-daemon --console=plain bootRun; exec sleep infinity"]

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /workspace/learning-chinese-backend/build/libs/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
