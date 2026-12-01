' Lanza publicar_local.sh sin abrir ninguna ventana (lo usa el Programador de tareas de Windows)
CreateObject("WScript.Shell").Run """C:\Program Files\Git\bin\bash.exe"" -l ""C:\Users\agelv\Documents\archivo-oculto\herramientas\publicar_local.sh""", 0, False
