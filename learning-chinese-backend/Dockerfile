FROM maven:3.9.13-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY learning-chinese-backend/pom.xml learning-chinese-backend/pom.xml
COPY learning-chinese-backend/src/main learning-chinese-backend/src/main
COPY database/migration database/migration
COPY database/queries database/queries
RUN mvn -B -ntp -f learning-chinese-backend/pom.xml -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /workspace/learning-chinese-backend/target/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
