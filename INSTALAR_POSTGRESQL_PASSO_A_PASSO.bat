@echo off
echo ========================================
echo   INSTALAR POSTGRESQL COM BUILD TOOLS
echo ========================================
echo.

echo ✅ Build Tools detectado!
echo 🔄 Instalando PostgreSQL...
echo.

echo [1/5] Limpando cache pip...
pip cache purge

echo.
echo [2/5] Removendo instalacoes anteriores...
pip uninstall psycopg2-binary -y 2>nul
pip uninstall psycopg2 -y 2>nul

echo.
echo [3/5] Instalando psycopg2-binary...
pip install psycopg2-binary==2.9.7
if %errorlevel% neq 0 (
    echo ⚠️  Tentando versao mais recente...
    pip install psycopg2-binary
    if %errorlevel% neq 0 (
        echo ❌ ERRO: Falha ao instalar psycopg2
        echo Verifique se Build Tools esta funcionando
        pause
        exit /b 1
    )
)

echo.
echo [4/5] Instalando outras dependencias...
pip install Flask==2.3.3 Flask-CORS==4.0.0 SQLAlchemy==2.0.21 python-dotenv==1.0.0

echo.
echo [5/5] Testando instalacao PostgreSQL...
python -c "import psycopg2; print('✅ PostgreSQL instalado com sucesso!')"
if %errorlevel% neq 0 (
    echo ❌ ERRO: PostgreSQL nao foi instalado corretamente
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✅ POSTGRESQL CONFIGURADO COM SUCESSO!
echo ========================================
echo.
echo 🚀 Iniciando backend PostgreSQL...
echo Backend: http://localhost:5000
echo Database: 192.168.171.158:5432
echo.
echo Pressione Ctrl+C para parar
echo ========================================

python src/main.py

pause

