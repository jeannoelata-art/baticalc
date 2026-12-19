# BatiCalc Phone Testing Instructions

## Device
- Tecno Spark 20 (Android browser)
- Single HTML file application, no external libraries

## Test Scenarios

### Test 1: JSON Parsing Tolerance (Bug A)
**Goal**: Ensure the assistant can parse JSON even when the AI response has text around the JSON object.

**Test Steps**:
1. Open BatiCalc in the browser
2. Send the following messages to the assistant (type in the input field and press Enter):
   - "voici un devis: {"reponse": "Bonjour", "champs": {"fondation_longueur": 10}, "pret": false}"
   - "assistant, donne-moi un devis pour fondation {"longueur": 14, "largeur": 10}"
   - Simple numeric responses like "10", "14 x 3"

**Expected Results**:
- The assistant should parse the JSON and display the response
- No "Je n'ai pas compris" errors for numeric responses
- The devis should be calculated with the provided values

### Test 2: Context Passing (Bug B)
**Goal**: Ensure the assistant knows which field the user is responding to.

**Test Steps**:
1. Start a new conversation
2. Send: "je veux faire une fondation"
3. The assistant should ask for the foundation dimensions
4. Send: "10" (just the number)
5. The assistant should recognize this as the length and not ask "Quelle longueur ?"
6. Send: "12" - the assistant should recognize this as the width

**Expected Results**:
- After step 4, the assistant should update the form without asking another question
- After step 6, both length and width should be filled
- No "Je n'ai pas compris" after simple numeric responses

### Test 3: Logical Deductions (Bug C)
**Goal**: Ensure the assistant makes logical deductions for area measurements.

**Test Steps**:
1. Send: "fondation 100 m²"
2. The assistant should auto-fill 10×10 square (longueur=10, largeur=10)
3. Send: "fondation 10 x 12" - the assistant should fill longueur=10, largeur=12
4. Send: "10 sur 12" - the assistant should fill parpaing 12

**Expected Results**:
- After step 1, the form should show longueur=10, largeur=10 without further questions
- After step 2, longueur=10, largeur=12
- The devis should calculate immediately

### Test 4: Question Reduction (Bug D)
**Goal**: Ensure the assistant sends maximum one question at a time and never says "Je n'ai pas compris" for simple numbers.

**Test Steps**:
1. Start a new conversation
2. Send: "maison 100 m²"
3. Continue sending short numeric responses: "10", "20", "15" etc.
4. Observe the assistant behavior

**Expected Results**:
- Maximum one question at a time
- Never "Je n'ai pas compris" after numeric responses
- The assistant should accept numbers directly as field values

### Test 5: Valeurs Comprises Frame (Bug E)
**Goal**: Ensure the "Valeurs comprises" frame displays recognized values and updates per message.

**Test Steps**:
1. Start a new conversation
2. Send: "longueur 10"
3. Send: "largeur 12"
3. Observe the "Valeurs comprises" frame (should show recognized values)
4. Send: "hauteur 5"
5. Observe the frame updates with the new value

**Expected Results**:
- The frame should show "Valeurs comprises jusqu'ici" with each recognized value
- The form fields should fill as values are provided
- The button "Remplir le formulaire « Mon projet »" should work

### Test 6: Typo-Ridged Phrases
**Goal**: Ensure the assistant tolerates faults and abbreviations.

**Test Steps**:
1. Send: "élévation 14 x 3" (standard format)
2. Send: "14 x 3" (abbreviated)
3. Send: "14 sur 3" (french abbreviation)
4. Send: "14*3" (symbol notation)

**Expected Results**:
- All should be interpreted as longueur=14m, hauteur=3m
- The devis should calculate immediately
- No "Je n'ai pas compris" errors

## Quick Test Commands

### Test A: Fondation sequence
```
Message 1: "je veux faire une fondation"
Message 2: "100 m²"  (should auto-fill 10x10)
Message 3: "10"     (should be recognized as length if not auto-filled)
Message 4: "12"     (should be recognized as width)
```

### Test B: Dimensions directes
```
Message 1: "10 x 12"
Expected: longueur=10, largeur=12, devis calculated
```

### Test C: Simple number response
```
After assistant asks for a dimension:
Message: "15"
Expected: The dimension is filled, no "Je n'ai pas compris"
```

## Troubleshooting

If "Je n'ai pas compris" appears:
1. Check that the assistant has at least 12 messages in history (the code sends the 12 most recent)
2. Ensure the Deepseek API key is configured
3. Verify the network connection

If the "Valeurs comprises" frame doesn't update:
1. Check that the assistant response contains valid JSON with "champs" object
2. Ensure the browser console has no errors
3. Refresh the page and try again

## Notes
- All existing calculations remain unchanged
- The assistant uses Deepseek API via https://api.deepseek.com/chat/completions
- The assistant model is "deepseek-flash"
- Maximum 20 messages per day per user