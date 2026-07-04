package com.bloodbank.util;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class BloodCompatibilityUtil {

    /**
     * Returns a list of compatible donor blood groups for a given recipient blood group.
     */
    public static List<String> getCompatibleDonors(String recipientGroup) {
        if (recipientGroup == null) return Collections.emptyList();
        
        switch (recipientGroup.toUpperCase().trim()) {
            case "O-":
                return Arrays.asList("O-");
            case "O+":
                return Arrays.asList("O-", "O+");
            case "A-":
                return Arrays.asList("O-", "A-");
            case "A+":
                return Arrays.asList("O-", "O+", "A-", "A+");
            case "B-":
                return Arrays.asList("O-", "B-");
            case "B+":
                return Arrays.asList("O-", "O+", "B-", "B+");
            case "AB-":
                return Arrays.asList("O-", "A-", "B-", "AB-");
            case "AB+":
                return Arrays.asList("O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+");
            default:
                return Collections.emptyList();
        }
    }
}
