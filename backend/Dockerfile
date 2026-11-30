# wORGit backend for Vercel's Container runtime (also runs anywhere Docker runs).
# Build stage: Maven with Java 21. Tests are not run here; run `mvn test` on your machine before pushing.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q -DskipTests package

# Run stage: Java 21 runtime only (the code targets Java 17 and runs on 21).
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Vercel sends traffic to port 80 unless the project sets PORT; Spring reads PORT (application.yml).
ENV PORT=80
# Faster start after the instance scales to zero; memory sized to the function (2 GB on Hobby).
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:TieredStopAtLevel=1 -XX:+UseSerialGC"
EXPOSE 80
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
