FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

COPY ["GuardianAI.Api/GuardianAI.Api.csproj", "GuardianAI.Api/"]
COPY ["GuardianAI.Data/GuardianAI.Data.csproj", "GuardianAI.Data/"]
COPY ["GuardianAI.Models/GuardianAI.Models.csproj", "GuardianAI.Models/"]
COPY ["GuardianAI.Services/GuardianAI.Services.csproj", "GuardianAI.Services/"]
RUN dotnet restore "GuardianAI.Api/GuardianAI.Api.csproj"

COPY . .
WORKDIR "/src/GuardianAI.Api"
RUN dotnet build "GuardianAI.Api.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "GuardianAI.Api.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "GuardianAI.Api.dll"]
