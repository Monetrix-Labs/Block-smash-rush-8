@echo off
echo Building Block Smash Rush Game for Mobile Deployment...
echo.

REM Create build directory
if not exist "build" mkdir build
if not exist "build\css" mkdir build\css
if not exist "build\js" mkdir build\js

REM Copy and minify CSS
echo Minifying CSS...
powershell -Command "(Get-Content styles.css) -replace '/\*.*?\*/', '' -replace '\s+', ' ' -replace ';\s*}', '}' | Out-File -Encoding UTF8 build\css\styles.min.css"

REM Copy and minify JavaScript
echo Minifying JavaScript...
powershell -Command "(Get-Content game.js) -replace '/\*.*?\*/', '' -replace '//.*$', '' -replace '\s+', ' ' | Out-File -Encoding UTF8 build\js\game.min.js"

REM Create optimized HTML
echo Creating optimized HTML...
powershell -Command "(Get-Content index.html) -replace 'styles.css', 'css/styles.min.css' -replace 'game.js', 'js/game.min.css' | Out-File -Encoding UTF8 build\index.html"

REM Copy other files
echo Copying assets...
copy manifest.json build\
copy sw.js build\
copy README.md build\

REM Create .htaccess for Apache servers
echo Creating .htaccess...
echo AddType application/x-web-app-manifest+json .webapp > build\.htaccess
echo AddType text/cache-manifest .appcache >> build\.htaccess
echo. >> build\.htaccess
echo # Enable compression >> build\.htaccess
echo ^<IfModule mod_deflate.c^> >> build\.htaccess
echo   AddOutputFilterByType DEFLATE text/css text/javascript application/javascript application/x-javascript text/html application/xhtml+xml application/xml >> build\.htaccess
echo ^</IfModule^> >> build\.htaccess
echo. >> build\.htaccess
echo # Cache static files >> build\.htaccess
echo ^<IfModule mod_expires.c^> >> build\.htaccess
echo   ExpiresActive on >> build\.htaccess
echo   ExpiresByType text/css "access plus 1 year" >> build\.htaccess
echo   ExpiresByType application/javascript "access plus 1 year" >> build/.htaccess
echo   ExpiresByType image/png "access plus 1 year" >> build\.htaccess
echo   ExpiresByType image/jpeg "access plus 1 year" >> build\.htaccess
echo   ExpiresByType image/gif "access plus 1 year" >> build\.htaccess
echo ^</IfModule^> >> build\.htaccess

echo.
echo Build complete! Files are in the 'build' directory.
echo.
echo To test locally:
echo   cd build
echo   python -m http.server 8000
echo   Then open http://localhost:8000
echo.
echo To deploy to Android:
echo   1. Upload build folder to web server
echo   2. Use WebView wrapper or PWA builder
echo   3. Test on Android devices
echo.
pause
