"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import questionsData from "../app/questions.json";

const INITIAL_LIVES = 5;
// const TIME_PER_QUESTION = 60;
const XP_PER_CORRECT_ANSWER = 100;

const levels = [
  { level: 1, name: "Estudante SAP", xpRequired: 0 },
  { level: 2, name: "Estagiário SAP", xpRequired: 1000 },
  { level: 3, name: "Trainee SAP", xpRequired: 2000 },
  { level: 4, name: "Consultor Jr.", xpRequired: 6000 },
  { level: 5, name: "Consultor Pleno ", xpRequired: 10000 },
  { level: 6, name: "Consultor Sênior", xpRequired: 15000 },
];

type Question = {
  id: number;
  pergunta: string;
  alternativas: string[];
  respostasCorretas: string[];
};
type QuestionsByCategory = { [category: string]: Question[] };

type UserProfile = {
  xp: number;
  level: number;
};

const HeartIcon = ({ className }: { className: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

export default function HomePage() {
  const [gameState, setGameState] = useState<
    "menu" | "playing" | "gameOver" | "quizFinished"
  >("menu");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [lives, setLives] = useState(INITIAL_LIVES);
  // const [timer, setTimer] = useState(TIME_PER_QUESTION);

  const [userProfile, setUserProfile] = useState<UserProfile>({
    xp: 0,
    level: 1,
  });
  const [notification, setNotification] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>("");
  const [inputName, setInputName] = useState<string>("");
  const [isNameSet, setIsNameSet] = useState<boolean>(false);

  const categories = Object.keys(questionsData);
  const questions = selectedCategory
    ? (questionsData as QuestionsByCategory)[selectedCategory]
    : [];
  const currentQuestion = questions[currentQuestionIndex];

  useEffect(() => {
    const savedName = localStorage.getItem("sapQuizPlayerName");
    if (savedName && savedName.trim() !== "") {
      setPlayerName(savedName);
      setIsNameSet(true);
    }
    const savedData = localStorage.getItem("sapQuizUserProfile");
    if (savedData) {
      setUserProfile(JSON.parse(savedData));
    }
  }, []);

  const saveUserProfile = (profile: UserProfile) => {
    localStorage.setItem("sapQuizUserProfile", JSON.stringify(profile));
    setUserProfile(profile);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputName.trim() !== "") {
      const name = inputName.trim();
      setPlayerName(name);
      localStorage.setItem("sapQuizPlayerName", name);
      setIsNameSet(true);
    }
  };

  const showNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const awardXpAndCheckLevelUp = (currentProfile: UserProfile) => {
    const newXp = currentProfile.xp + XP_PER_CORRECT_ANSWER;
    let newLevel = currentProfile.level;

    const nextLevelInfo = levels.find(
      (l) => l.level === currentProfile.level + 1,
    );
    if (nextLevelInfo && newXp >= nextLevelInfo.xpRequired) {
      newLevel = nextLevelInfo.level;
      showNotification(`🎉 Nível Up! Você agora é ${nextLevelInfo.name}!`);
    }

    const newProfile = { ...currentProfile, xp: newXp, level: newLevel };
    saveUserProfile(newProfile);
  };

  const handleNextStep = useCallback(() => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswers([]);
      setShowFeedback(false);
      // setTimer(TIME_PER_QUESTION);
    } else {
      setGameState("quizFinished");
    }
  }, [currentQuestionIndex, questions.length]);

  const handleAnswerSubmit = (isMatch: boolean) => {
    setShowFeedback(true);
    setIsCorrect(isMatch);

    if (isMatch) {
      setScore((prev) => prev + 1);
      awardXpAndCheckLevelUp(userProfile);
    } else {
      const newLives = lives - 1;
      setLives(newLives);
      if (newLives <= 0) {
        setTimeout(() => setGameState("gameOver"), 2000);
        return;
      }
    }

    setTimeout(handleNextStep, 2000);
  };

  const handleSubmit = () => {
    if (selectedAnswers.length === 0 || showFeedback) return;
    const correctAnswers = currentQuestion.respostasCorretas;
    const isMatch =
      correctAnswers.length === selectedAnswers.length &&
      correctAnswers.every((answer) => selectedAnswers.includes(answer));
    handleAnswerSubmit(isMatch);
  };

  const handleAnswerClick = (answer: string) => {
    if (showFeedback) return;
    setSelectedAnswers((prev) =>
      prev.includes(answer)
        ? prev.filter((a) => a !== answer)
        : [...prev, answer],
    );
  };

  const handleSelectCategory = (category: string) => {
    setSelectedCategory(category);
    setCurrentQuestionIndex(0);
    setScore(0);
    setSelectedAnswers([]);
    setShowFeedback(false);
    setIsCorrect(false);
    setLives(INITIAL_LIVES);
    // setTimer(TIME_PER_QUESTION);
    setGameState("playing");
  };

  const handleBackToMenu = () => {
    setGameState("menu");
  };

  // useEffect(() => {
  //   if (gameState !== "playing" || showFeedback) return;

  // const interval = setInterval(() => {
  //   setTimer((prev) => {
  //     if (prev <= 1) {
  //       clearInterval(interval);
  //       handleAnswerSubmit(false);
  //       return 0;
  //     }
  //     return prev - 1;
  //   });
  // }, 1000);

  //   return () => clearInterval(interval);
  // }, [gameState, showFeedback, handleAnswerSubmit]);

  if (!isNameSet) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-purple-900 flex flex-col items-center justify-center p-4 text-white">
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl font-extrabold mb-2">
            Bem-vindo ao SAP Learning Quiz!
          </h1>
          <p className="text-xl text-indigo-200">
            Para começar, digite seu nome abaixo:
          </p>
        </motion.div>
        <motion.form
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleNameSubmit}
          className="w-full max-w-sm flex flex-col gap-4 items-center"
        >
          <input
            type="text"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            placeholder="Seu nome"
            className="w-full px-4 py-3 text-lg text-center bg-white/10 rounded-lg border-2 border-white/20 focus:border-white focus:outline-none transition-all"
            maxLength={25}
          />
          <button
            type="submit"
            className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!inputName.trim()}
          >
            Começar a Jornada!
          </button>
        </motion.form>
      </div>
    );
  }

  if (gameState === "menu") {
    const currentLevelInfo =
      levels.find((l) => l.level === userProfile.level) || levels[0];
    const nextLevelInfo = levels.find((l) => l.level === userProfile.level + 1);
    const xpForNextLevel = nextLevelInfo
      ? nextLevelInfo.xpRequired - (currentLevelInfo.xpRequired || 0)
      : 0;
    const xpProgress = nextLevelInfo
      ? userProfile.xp - (currentLevelInfo.xpRequired || 0)
      : 0;
    const progressPercentage =
      xpForNextLevel > 0 ? (xpProgress / xpForNextLevel) * 100 : 100;

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-800 to-purple-900 flex flex-col items-center justify-start md:justify-center p-4 pt-16 md:pt-4 relative">
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="absolute top-5 bg-green-500 text-white font-bold py-3 px-6 rounded-lg shadow-xl z-50"
            >
              {" "}
              {notification}{" "}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="w-full max-w-xs bg-white/10 p-4 rounded-lg text-white mb-8 md:absolute md:top-5 md:left-5 md:mb-0 z-10">
          <h3
            className="font-bold text-lg truncate text-center"
            title={playerName}
          >
            {playerName}
          </h3>
          <p className="text-sm text-indigo-300 text-center">
            {currentLevelInfo.name}
          </p>
          <div className="w-full bg-black/30 rounded-full h-2.5 mt-2">
            <div
              className="bg-green-400 h-2.5 rounded-full"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
          <p className="text-xs text-center mt-1">
            {userProfile.xp} /{" "}
            {nextLevelInfo ? nextLevelInfo.xpRequired : "MAX"} XP
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center w-full"
        >
          <h1 className="text-2xl md:text-4xl font-bold text-white mb-10">
            Bem-vindo(a) de volta, {playerName}!
          </h1>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
          {categories.map((category) => (
            <motion.button
              key={category}
              onClick={() => handleSelectCategory(category)}
              className="bg-white/10 backdrop-blur-md p-6 rounded-lg text-white font-bold text-xl md:text-2xl border border-white/20 hover:bg-white/20 transition-all duration-300"
              whileHover={{ scale: 1.05, y: -5 }}
            >
              {category}
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  if (gameState === "gameOver") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-800 to-black flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg text-center"
        >
          <h1 className="text-5xl font-bold text-red-600 mb-6">Game Over!</h1>
          <p className="text-2xl text-gray-700 mb-8">
            Você ficou sem vidas. Sua pontuação final na partida foi:{" "}
            <span className="font-extrabold text-gray-900">{score}</span>
          </p>
          <button
            onClick={handleBackToMenu}
            className="bg-gray-700 hover:bg-gray-800 text-white font-bold py-3 px-6 rounded-lg transition duration-300 ease-in-out transform hover:scale-105"
          >
            Voltar ao Menu
          </button>
        </motion.div>
      </div>
    );
  }

  if (gameState === "quizFinished") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-800 to-purple-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg text-center"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-6">
            Quiz Finalizado!
          </h1>
          <p className="text-2xl text-gray-700 mb-8">
            Sua pontuação:{" "}
            <span className="font-extrabold text-indigo-600">
              {score} / {questions.length}
            </span>
          </p>
          <button
            onClick={handleBackToMenu}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition duration-300 ease-in-out transform hover:scale-105"
          >
            Voltar ao Menu
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-800 to-purple-900 flex items-center justify-center p-4">
      <motion.div
        key={currentQuestion?.id}
        initial={{ opacity: 0, x: 100 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -100 }}
        transition={{ duration: 0.5 }}
        className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg relative"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-8 bg-white px-6 py-2 rounded-full shadow-lg">
          <div className="flex items-center gap-2">
            {/* <span className="font-bold text-lg text-indigo-600">{timer}s</span> */}
          </div>
          <div className="flex items-center gap-1">
            {Array(lives)
              .fill(0)
              .map((_, i) => (
                <HeartIcon key={i} className="w-6 h-6 text-red-500" />
              ))}
            {Array(INITIAL_LIVES - lives)
              .fill(0)
              .map((_, i) => (
                <HeartIcon key={i} className="w-6 h-6 text-gray-300" />
              ))}
          </div>
        </div>
        <div className="pt-8 mb-6 text-center">
          <span className="text-sm font-semibold text-indigo-500 uppercase">
            {selectedCategory}
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800 mt-2">
            {currentQuestion?.pergunta}
          </h2>
        </div>
        <div className="space-y-3 mb-6">
          {currentQuestion?.alternativas.map((alt) => (
            <motion.button
              key={alt}
              onClick={() => handleAnswerClick(alt)}
              className={`block w-full text-left py-3 px-4 rounded-lg border-2 transition-all duration-200 ${
                showFeedback
                  ? currentQuestion.respostasCorretas.includes(alt)
                    ? "bg-green-100 border-green-500 text-green-800 font-semibold"
                    : selectedAnswers.includes(alt)
                      ? "bg-red-100 border-red-500 text-red-800 font-semibold"
                      : "bg-white border-gray-300 text-gray-800"
                  : selectedAnswers.includes(alt)
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-md"
                    : "bg-white border-gray-300 text-gray-800 hover:border-indigo-400"
              }`}
              disabled={showFeedback}
            >
              {alt}
            </motion.button>
          ))}
        </div>
        {!showFeedback && (
          <button
            onClick={handleSubmit}
            className="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-bold py-3 px-4 rounded-lg transition duration-300 ease-in-out transform disabled:opacity-50"
            disabled={selectedAnswers.length === 0}
          >
            Confirmar Resposta
          </button>
        )}
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 rounded-lg text-center mt-4 ${
                isCorrect ? "bg-green-500 text-white" : "bg-red-500 text-white"
              }`}
            >
              {isCorrect ? "🎉 Correto!" : "❌ Incorreto!"}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="mt-6 text-sm text-gray-600 text-center">
          Pontuação: {score} | Pergunta: {currentQuestionIndex + 1} /{" "}
          {questions.length}
        </div>
      </motion.div>
    </div>
  );
}
