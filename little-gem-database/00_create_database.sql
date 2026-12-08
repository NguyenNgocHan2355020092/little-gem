-- SQL Server 2019+. Run in SSMS or sqlcmd. Does not drop an existing database.
USE [master];
GO
IF DB_ID(N'LittleGem') IS NULL
    EXEC(N'CREATE DATABASE [LittleGem] COLLATE Latin1_General_100_CI_AS');
GO
