from flask import Flask, render_template, request, jsonify
from scam_detector import ScamDetector

app = Flask(__name__)

# Initialize AI model globally
detector = ScamDetector()

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/dashboard")
def dashboard():
    return render_template("dashboard.html")

@app.route("/predict", methods=["POST"])
def predict():
    data = request.json
    message = data.get("message", "")

    # Run AI Analysis
    result = detector.analyze(message)

    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True)
