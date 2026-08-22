package com.codexo.util;

import java.util.stream.Collectors;

public final class JudgeOutputComparator {

    private JudgeOutputComparator() {
        // Prevent instantiation
    }

    public static String normalize(String output) {
        if (output == null) return "";
        return output.replace("\r\n", "\n")
                     .replace('\r', '\n')
                     .lines()
                     .map(String::stripTrailing)
                     .collect(Collectors.joining("\n"))
                     .strip();
    }

    public static boolean isMatch(String expected, String actual) {
        return normalize(expected).equals(normalize(actual));
    }
}
