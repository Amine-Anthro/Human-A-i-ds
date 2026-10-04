using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HumanitarianApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class MetaphorOnOng : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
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

            migrationBuilder.AddColumn<string>(
                name: "DonationUrl",
                table: "Ongs",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MetaphorLabelPlural",
                table: "Ongs",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "MetaphorLabelSingular",
                table: "Ongs",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "MetaphorType",
                table: "Ongs",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "ShortName",
                table: "Ongs",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "UnitsPerMillicent",
                table: "Ongs",
                type: "double precision",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "Website",
                table: "Ongs",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DonationUrl",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "MetaphorLabelPlural",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "MetaphorLabelSingular",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "MetaphorType",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "ShortName",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "UnitsPerMillicent",
                table: "Ongs");

            migrationBuilder.DropColumn(
                name: "Website",
                table: "Ongs");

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
        }
    }
}
