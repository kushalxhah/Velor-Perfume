import mongoose from 'mongoose';

const quizSubmissionSchema = new mongoose.Schema(
  {
    vibe: { type: String, required: true },
    note: { type: String, required: true },
    sillage: { type: String, required: true },
    matchedProductId: { type: String, required: true },
    matchedProductName: { type: String, required: true },
  },
  { timestamps: true }
);

const QuizSubmission = mongoose.model('QuizSubmission', quizSubmissionSchema);
export default QuizSubmission;
