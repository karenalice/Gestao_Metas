@echo off
echo ========================================
echo   SISTEMA DE METAS INTERNACIONAIS
echo   Backend Local - SQLite (SEM COMPILACAO)
echo ========================================
echo.

echo [1/4] Verificando Python...
python --version
if %errorlevel% neq 0 (
    echo ERRO: Python nao encontrado!
    echo Instale Python 3.8+ em: https://python.org
    pause
    exit /b 1
)

echo.
echo [2/4] Tentando instalar dependencias PostgreSQL...
cd backend_metas
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo.
    echo ⚠️  ERRO: Falha ao instalar PostgreSQL (precisa Visual C++)
    echo 🔄 Usando versao SQLite alternativa (sem compilacao)...
    echo.
    
    echo [3/4] Instalando dependencias SQLite...
    pip install -r requirements_alternativo.txt
    if %errorlevel% neq 0 (
        echo ERRO: Falha ao instalar dependencias basicas!
        pause
        exit /b 1
    )
    
    echo.
    echo [4/4] Iniciando backend SQLite...
    echo Backend rodara em: http://localhost:5000
    echo Database: SQLite Local (arquivo .db)
    echo.
    echo Pressione Ctrl+C para parar o servidor
    echo ========================================
    python src/main_sqlite.py
) else (
    echo.
    echo [3/4] PostgreSQL instalado com sucesso!
    echo [4/4] Iniciando backend PostgreSQL...
    echo Backend rodara em: http://localhost:5000
    echo PostgreSQL: 192.168.171.158:5432
    echo.
    echo Pressione Ctrl+C para parar o servidor
    echo ========================================
    python src/main.py
)

pause

