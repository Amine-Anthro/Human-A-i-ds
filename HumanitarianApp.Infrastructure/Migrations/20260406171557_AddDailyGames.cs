using System;
using System.Collections.Generic;
using HumanitarianApp.Core.Entities;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace HumanitarianApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddDailyGames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "AmountCents",
                table: "Contributions",
                newName: "AmountMillicents");

            migrationBuilder.AddColumn<string>(
                name: "MetaphorLabelPlural",
                table: "Causes",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "MetaphorLabelSingular",
                table: "Causes",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "MetaphorType",
                table: "Causes",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "UnitsPerMillicent",
                table: "Causes",
                type: "double precision",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.CreateTable(
                name: "DailyWords",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Word = table.Column<string>(type: "text", nullable: false),
                    Hint = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DailyWords", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "MemoryCardSets",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Cards = table.Column<List<MemoryCard>>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MemoryCardSets", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "UserDailyProgresses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<string>(type: "text", nullable: false),
                    Date = table.Column<DateOnly>(type: "date", nullable: false),
                    QuizCompleted = table.Column<bool>(type: "boolean", nullable: false),
                    WordleCompleted = table.Column<bool>(type: "boolean", nullable: false),
                    MemoryCompleted = table.Column<bool>(type: "boolean", nullable: false),
                    ImpactMillicents = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserDailyProgresses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserDailyProgresses_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UserDailyProgresses_UserId_Date",
                table: "UserDailyProgresses",
                columns: new[] { "UserId", "Date" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DailyWords");

            migrationBuilder.DropTable(
                name: "MemoryCardSets");

            migrationBuilder.DropTable(
                name: "UserDailyProgresses");

            migrationBuilder.DropColumn(
                name: "MetaphorLabelPlural",
                table: "Causes");

            migrationBuilder.DropColumn(
                name: "MetaphorLabelSingular",
                table: "Causes");

            migrationBuilder.DropColumn(
                name: "MetaphorType",
                table: "Causes");

            migrationBuilder.DropColumn(
                name: "UnitsPerMillicent",
                table: "Causes");

            migrationBuilder.RenameColumn(
                name: "AmountMillicents",
                table: "Contributions",
                newName: "AmountCents");
        }
    }
}
