import pandas as pd
import nltk
import pickle
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

nltk.download('stopwords')

# Load dataset
data = pd.read_csv("dataset/scam_messages.csv")

X = data['message']
y = data['label']

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# ML Pipeline
model = Pipeline([
    ('tfidf', TfidfVectorizer(stop_words='english')),
    ('classifier', MultinomialNB())
])

# Train model
model.fit(X_train, y_train)

# Save model
with open("model/scam_model.pkl", "wb") as file:
    pickle.dump(model, file)

print("Model trained and saved successfully!")
