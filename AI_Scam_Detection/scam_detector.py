import re
from transformers import pipeline

class ScamDetector:
    def __init__(self):
        # We use a very lightweight tiny-bert fine-tuned on SMS spam for fast inference
        print("Loading AI Model (Transformers)...")
        # In this model, label 'LABEL_1' is spam, 'LABEL_0' is ham
        self.classifier = pipeline("text-classification", model="mrm8488/bert-tiny-finetuned-sms-spam-detection")
        print("AI Model Loaded Successfully.")
        
        self.risk_patterns = {
            "urgency": [r"\burgent\b", r"\bimmediately\b", r"\bact now\b", r"\bhurry\b", r"\basap\b"],
            "money": [r"\bupi\b", r"\brefund\b", r"\bpayment\b", r"\bbank account\b", r"\blottery\b", r"\bwon\b", r"\bcash prize\b"],
            "link": [r"\bhttp[s]?://\S+", r"\blink\b", r"\bclick\b", r"\bclick here\b"],
            "crypto": [r"\bcrypto\b", r"\bbitcoin\b", r"\binvestment\b", r"\breturns\b"],
            "verification": [r"\bverify\b", r"\bkyc\b", r"\bupdate account\b", r"\bblocked\b", r"\bsuspended\b"]
        }

    def _get_highlights_and_reasons(self, text):
        lower_text = text.lower()
        highlights = set()
        reasons = []

        for category, patterns in self.risk_patterns.items():
            matched = False
            for pattern in patterns:
                matches = re.finditer(pattern, lower_text)
                for match in matches:
                    # Append the actual word from original text that matched
                    highlights.add(text[match.start():match.end()])
                    matched = True
            
            if matched:
                if category == "urgency": reasons.append("Urgency language detected.")
                elif category == "money": reasons.append("Requests for money or mentions of windfalls.")
                elif category == "link": reasons.append("Suspicious links or click instructions.")
                elif category == "crypto": reasons.append("Unrealistic investment or crypto promises.")
                elif category == "verification": reasons.append("Fake account verification/blocking threats.")

        if not reasons:
            reasons.append("No specific key indicators found, but language resembles known scams.")

        return list(highlights), " ".join(reasons)

    def analyze(self, message):
        if not message or not message.strip():
            return {
                "label": "not_scam",
                "confidence": 0.0,
                "reason": "Empty message",
                "highlights": []
            }

        # Model Prediction
        result = self.classifier(message)[0]
        label_raw = result['label']
        confidence = round(result['score'] * 100, 2)
        
        # Determine actual label ('LABEL_1' is spam/scam in this specific model)
        # Note: If label is LABEL_0, confidence is probability of NOT SPAM.
        # So we adjust confidence to always mean "probability of SCAM"
        if label_raw == 'LABEL_1':
            is_scam = True
        else:
            is_scam = False
            # Confidence given is for 'LABEL_0' (Safe). Risk of scam is 100 - confidence
            confidence = round(100.0 - confidence, 2)

        # Decide final label based on output risk. Sometimes rule-based overrides can be used,
        # but we rely on the NN model for the primary probability.
        label = "scam" if is_scam else "not_scam"

        highlights, reason = self._get_highlights_and_reasons(message)
        
        # If it's safe, clear reasons unless we detect weird things but network says safe
        if not is_scam:
            if not highlights:
                reason = "This message lacks common scam markers and appears legitimate."
            else:
                reason = "Contains suspicious keywords, but overall context appears safe."

        return {
            "label": label,
            "confidence": confidence,
            "reason": reason,
            "highlights": highlights
        }
