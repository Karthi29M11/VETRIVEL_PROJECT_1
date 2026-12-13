using System.Globalization;

namespace BillingApi;

// The same rules as the forms, so bad data can't get in any other way
public static class Rules
{
    // Letters and spaces only (Tamil letters and their vowel signs count as letters)
    public static bool IsName(string s) =>
        s.Length > 0 && s.All(c => c == ' ' || char.IsLetter(c) ||
            CharUnicodeInfo.GetUnicodeCategory(c) is UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark);

    // Exactly 10 digits
    public static bool IsPhone(string s) => s.Length == 10 && s.All(char.IsAsciiDigit);
}