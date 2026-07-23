import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import Navbar from "../components/layout/Navbar.jsx";
import PlayerList from "../components/lobby/PlayerList.jsx";
import Chat from "../components/lobby/Chat.jsx";
import GameSettings from "../components/lobby/GameSettings.jsx";
import DrawingSettings from "../components/lobby/DrawingSettings.jsx";
import BingoCard from "../components/game/BingoCard.jsx";
import NumberPad from "../components/game/NumberPad.jsx";
import OpponentsPanel from "../components/game/OpponentsPanel.jsx";
import CustomCardBuilder from "../components/game/CustomCardBuilder.jsx";
import VictoryModal from "../components/game/VictoryModal.jsx";
import ProgressBar from "../components/game/ProgressBar.jsx";
import DrawingCanvas from "../components/game/DrawingCanvas.jsx";
import GuessPanel from "../components/game/GuessPanel.jsx";
import RoundBanner from "../components/game/RoundBanner.jsx";
import DrawingLeaderboard from "../components/game/DrawingLeaderboard.jsx";
import DrawingGameOver from "../components/game/DrawingGameOver.jsx";
import Sequence13Settings from "../components/lobby/Sequence13Settings.jsx";
import Sequence13Hand from "../components/game/Sequence13Hand.jsx";
import Sequence13OpponentHand from "../components/game/Sequence13OpponentHand.jsx";
import Sequence13Piles from "../components/game/Sequence13Piles.jsx";
import Sequence13TurnBanner from "../components/game/Sequence13TurnBanner.jsx";
import Sequence13MatchEnd from "../components/game/Sequence13MatchEnd.jsx";

export default function Room() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { connect, emit, on, disconnect } = useSocket();

  const [roomState, setRoomState] = useState(null);
  const [error, setError] = useState("");
  const [closedReason, setClosedReason] = useState("");
  const [messages, setMessages] = useState([]);
  const errorTimeout = useRef(null);

  // Bingo state
  const [gameState, setGameState] = useState(null);
  const [myCard, setMyCard] = useState(null);
  const [settings, setSettings] = useState({ grid_size: 5, card_mode: "random" });
  const [needsCardSubmission, setNeedsCardSubmission] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [victoryData, setVictoryData] = useState(null);

  // Drawing state
  const [drawingState, setDrawingState] = useState(null);
  const [myWord, setMyWord] = useState(null);
  const [strokes, setStrokes] = useState([]);
  const [guesses, setGuesses] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [roundBanner, setRoundBanner] = useState(null);
  const [roundEndInfo, setRoundEndInfo] = useState(null);
  const [typingMap, setTypingMap] = useState({});
  const [drawingGameOver, setDrawingGameOver] = useState(null);
  const typingTimersRef = useRef({});
  const lastTypingEmitRef = useRef(0);

  // Sequence 13 state
  const [seq13State, setSeq13State] = useState(null);
  const [seq13MatchOver, setSeq13MatchOver] = useState(null);

  const flashError = useCallback((message) => {
    setError(message);
    clearTimeout(errorTimeout.current);
    errorTimeout.current = setTimeout(() => setError(""), 3500);
  }, []);

  useEffect(() => {
    const socket = connect();

    const unsubscribers = [
      on("room_state", (data) => {
        setRoomState(data);
        setSettings({ grid_size: data.grid_size, card_mode: data.card_mode });
      }),

      // Bingo events
      on("game_state", (data) => {
        setGameState(data);
        if (data.winner_id) {
          setVictoryData({ winner_id: data.winner_id, rankings: data.rankings });
          setShowVictory(true);
        }
      }),
      on("your_card", (data) => {
        setMyCard(data.card);
        setNeedsCardSubmission(false);
      }),
      on("submit_card_required", () => {
        setMyCard(null);
        setNeedsCardSubmission(true);
      }),
      on("all_cards_ready", () => setNeedsCardSubmission(false)),
      on("game_won", (data) => {
        setVictoryData(data);
        setShowVictory(true);
      }),

      // Drawing events
      on("round_started", (data) => {
        setRoundBanner(data);
        setStrokes([]);
        setGuesses([]);
        setMyWord(null);
        setRoundEndInfo(null);
        setTimeRemaining(data.round_duration);
        setTypingMap({});
      }),
      on("your_word", (data) => setMyWord(data.word)),
      on("drawing_state", (data) => {
        setDrawingState(data);
        setStrokes(data.strokes || []);
        setTimeRemaining(data.time_remaining);
      }),
      on("draw_stroke", (data) => setStrokes((prev) => [...prev, data.stroke])),
      on("draw_clear", () => setStrokes([])),
      on("draw_undo", () => setStrokes((prev) => prev.slice(0, -1))),
      on("guess_result", (data) => setGuesses((prev) => [...prev, data])),
      on("round_ended", (data) => setRoundEndInfo(data)),
      on("typing", (data) => {
        setTypingMap((prev) => ({ ...prev, [data.user_id]: data.username }));
        clearTimeout(typingTimersRef.current[data.user_id]);
        typingTimersRef.current[data.user_id] = setTimeout(() => {
          setTypingMap((prev) => {
            const next = { ...prev };
            delete next[data.user_id];
            return next;
          });
        }, 2000);
      }),
      on("drawing_game_over", (data) => setDrawingGameOver(data)),

      // Sequence 13 events
      on("seq13_match_started", () => setSeq13MatchOver(null)),
      on("seq13_state", (data) => setSeq13State(data)),
      on("seq13_event", () => {}),
      on("seq13_match_over", (data) => setSeq13MatchOver(data)),

      on("chat_message", (data) => setMessages((prev) => [...prev, data])),
      on("room_closed", (data) => setClosedReason(data.reason)),
      on("player_disconnected", () => {}),
      on("returned_to_lobby", () => {
        setGameState(null);
        setMyCard(null);
        setNeedsCardSubmission(false);
        setShowVictory(false);
        setVictoryData(null);
        setDrawingState(null);
        setMyWord(null);
        setStrokes([]);
        setGuesses([]);
        setRoundBanner(null);
        setRoundEndInfo(null);
        setDrawingGameOver(null);
        setSeq13State(null);
        setSeq13MatchOver(null);
        setMessages((prev) => [
          ...prev,
          {
            username: "System",
            message: "Returned to lobby",
            system: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      }),
      on("error", (data) => flashError(data.message)),
    ];

    socket.on("connect", () => {
      emit("join_room", { token: localStorage.getItem("access_token"), code });
    });

    if (socket.connected) {
      emit("join_room", { token: localStorage.getItem("access_token"), code });
    }

    return () => {
      unsubscribers.forEach((off) => off());
      emit("leave_room", {});
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Local countdown ticking between server syncs
  useEffect(() => {
    if (!drawingState?.round_active) return;
    const interval = setInterval(() => {
      setTimeRemaining((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [drawingState?.round_active, drawingState?.round_number]);

  const handleStart = () => {
    emit("start_game", settings);
  };

  const handleStartDrawing = () => {
    emit("start_game", {});
  };

  const handleStartSequence13 = () => {
    emit("start_game", {});
  };

  const handleSeq13Draw = (source) => {
    emit("seq13_draw", { source });
  };

  const handleSeq13Discard = (cardId) => {
    emit("seq13_discard", { card_id: cardId });
  };

  const handlePick = (number) => {
    emit("pick_number", { number });
  };

  const handleSendChat = (message) => {
    emit("chat_message", { message });
  };

  const handleContinue = () => {
    emit("replay", {});
  };

  const handlePlayAgainSeq13 = () => {
    emit("start_game", {});
  };

  const handleLeaveRoom = () => {
    navigate("/");
  };

  const handleSubmitCard = (card) => {
    setMyCard(card);
    emit("submit_card", { card });
  };

  const handleStrokeComplete = (stroke) => {
    setStrokes((prev) => [...prev, stroke]);
    emit("draw_stroke", { stroke });
  };

  const handleClearCanvas = () => {
    setStrokes([]);
    emit("draw_clear", {});
  };

  const handleUndoStroke = () => {
    setStrokes((prev) => prev.slice(0, -1));
    emit("draw_undo", {});
  };

  const handleGuess = (text) => {
    emit("submit_guess", { text });
  };

  const handleTyping = () => {
    const now = Date.now();
    if (now - lastTypingEmitRef.current < 1200) return;
    lastTypingEmitRef.current = now;
    emit("typing", {});
  };

  if (closedReason) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="glass max-w-sm rounded-3xl p-8 text-center">
          <p className="text-4xl">🚪</p>
          <h2 className="mt-3 text-xl font-bold text-white">Room Closed</h2>
          <p className="mt-2 text-sm text-slate-400">{closedReason}</p>
          <button onClick={() => navigate("/")} className="btn-primary mt-6 w-full">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!roomState) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  const isHost = roomState.host_id === user.id;
  const isDrawingGame = roomState.game_type === "drawing";
  const isSequence13Game = roomState.game_type === "sequence13";
  const inGame = roomState.status === "in_progress";

  // Bingo derived state
  const bingoInGame = !isDrawingGame && !isSequence13Game && inGame && gameState;
  const isMyTurn = gameState?.current_turn === user.id;
  const myLetters = gameState?.players?.[user.id]?.letters || [];
  const word = gameState?.winning_word || "BINGO";

  // Drawing derived state
  const drawingInGame = isDrawingGame && inGame && drawingState;
  const isArtist = drawingState?.current_artist_id === user.id;
  const alreadyGuessed = drawingState?.correct_guessers?.includes(user.id) || false;
  const typingUsers = Object.values(typingMap);

  // Sequence 13 derived state
  const seq13InGame = isSequence13Game && inGame && seq13State;
  const seq13MyTurn = seq13State?.current_turn === user.id;
  const seq13CanDrawPile = seq13MyTurn && seq13State?.phase === "draw";
  const seq13CanDiscard = seq13MyTurn && seq13State?.phase === "discard";

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col overflow-hidden px-6 py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-white">Room</h1>
            <button
              onClick={() => navigator.clipboard.writeText(roomState.code)}
              className="glass flex items-center gap-2 rounded-xl px-4 py-1.5 font-mono text-base font-bold tracking-[0.25em] text-accent-300 transition-colors hover:bg-white/[0.08]"
              title="Copy room code"
            >
              {roomState.code}
              <span className="text-xs text-slate-500">copy</span>
            </button>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-400">
              {isDrawingGame ? "Drawing Game" : isSequence13Game ? "Sequence 13" : "Bingo"}
            </span>
          </div>
          <button onClick={() => emit("leave_room", {})} className="btn-danger">
            Leave Room
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-3 rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Lobby (shared for both game types) */}
        {!inGame && !needsCardSubmission && (
          <div className="grid flex-1 gap-6 overflow-y-auto lg:grid-cols-[1fr_320px]">
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-4 text-sm font-semibold text-slate-200">
                Players ({roomState.players.length}/{roomState.max_players})
              </h3>
              <PlayerList players={roomState.players} currentUserId={user.id} />
            </div>

            <div className="space-y-6">
              {isHost ? (
                isDrawingGame ? (
                  <DrawingSettings
                    onStart={handleStartDrawing}
                    canStart={roomState.players.length >= roomState.min_players}
                    playerCount={roomState.players.length}
                    minPlayers={roomState.min_players}
                    maxPlayers={roomState.max_players}
                  />
                ) : isSequence13Game ? (
                  <Sequence13Settings
                    onStart={handleStartSequence13}
                    canStart={
                      roomState.players.length >= roomState.min_players &&
                      roomState.players.length <= roomState.max_players
                    }
                    playerCount={roomState.players.length}
                    minPlayers={roomState.min_players}
                    maxPlayers={roomState.max_players}
                  />
                ) : (
                  <GameSettings
                    settings={settings}
                    onChange={setSettings}
                    onStart={handleStart}
                    canStart={roomState.players.length >= roomState.min_players}
                    playerCount={roomState.players.length}
                    minPlayers={roomState.min_players}
                  />
                )
              ) : (
                <div className="glass rounded-2xl p-6 text-center text-sm text-slate-400">
                  Waiting for the host to start the game...
                </div>
              )}
              <div className="h-72">
                <Chat
                  messages={messages}
                  onSend={handleSendChat}
                  currentUsername={user.username}
                />
              </div>
            </div>
          </div>
        )}

        {/* Bingo custom card entry */}
        {!isDrawingGame && needsCardSubmission && gameState && (
          <div className="flex flex-1 items-center justify-center overflow-y-auto">
            <CustomCardBuilder gridSize={gameState.grid_size} onSubmit={handleSubmitCard} />
          </div>
        )}

        {/* Bingo gameplay */}
        {bingoInGame && !needsCardSubmission && myCard && (
          <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[1fr_1fr_280px]">
            <div className="flex flex-col items-center gap-4 overflow-y-auto">
              <ProgressBar word={word} lettersEarned={myLetters} />
              <BingoCard card={myCard} crossed={gameState.players[user.id]?.crossed || []} gridSize={gameState.grid_size} />
            </div>
            <div className="flex flex-col items-center overflow-y-auto">
              <NumberPad
                gridSize={gameState.grid_size}
                maxNumber={gameState.grid_size * gameState.grid_size}
                calledNumbers={gameState.called_numbers}
                isMyTurn={isMyTurn}
                onPick={handlePick}
              />
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto">
              <OpponentsPanel
                players={gameState.players}
                currentUserId={user.id}
                currentTurn={gameState.current_turn}
                word={word}
              />
              <div className="h-64 min-h-0 flex-1">
                <Chat
                  messages={messages}
                  onSend={handleSendChat}
                  currentUsername={user.username}
                />
              </div>
            </div>
          </div>
        )}

        {bingoInGame && !myCard && gameState.card_mode === "custom" && !needsCardSubmission && (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Loading your card...
          </div>
        )}

        {/* Drawing gameplay */}
        {drawingInGame && (
          <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[1fr_280px]">
            <div className="flex flex-col gap-4 overflow-y-auto">
              <RoundBanner
                roundNumber={drawingState.round_number}
                totalRounds={drawingState.total_rounds}
                artistName={drawingState.players[drawingState.current_artist_id]?.username || ""}
                isArtist={isArtist}
                word={drawingState.word}
                wordLength={drawingState.word_length}
                timeRemaining={timeRemaining}
                roundDuration={drawingState.round_duration}
              />
              {roundEndInfo && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl bg-glow-amber/15 px-4 py-2.5 text-center text-sm font-medium text-glow-amber"
                >
                  Round over! The word was <span className="font-bold uppercase">{roundEndInfo.word}</span>
                </motion.div>
              )}
              <DrawingCanvas
                strokes={strokes}
                isArtist={isArtist}
                onStrokeComplete={handleStrokeComplete}
                onClear={handleClearCanvas}
                onUndo={handleUndoStroke}
              />
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto">
              <DrawingLeaderboard
                players={drawingState.players}
                currentUserId={user.id}
                artistId={drawingState.current_artist_id}
              />
              <div className="h-80 min-h-0 flex-1">
                <GuessPanel
                  isArtist={isArtist}
                  guesses={guesses}
                  onGuess={handleGuess}
                  onTyping={handleTyping}
                  typingUsers={typingUsers}
                  alreadyGuessed={alreadyGuessed}
                />
              </div>
            </div>
          </div>
        )}

        {/* Sequence 13 gameplay */}
        {seq13InGame && (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
            <Sequence13OpponentHand
              username={seq13State.opponent_username}
              cardCount={seq13State.opponent_card_count}
              isTheirTurn={!seq13MyTurn}
            />
            <Sequence13TurnBanner
              isMyTurn={seq13MyTurn}
              phase={seq13State.phase}
              turnCount={seq13State.turn_count}
            />
            <Sequence13Piles
              drawPileCount={seq13State.draw_pile_count}
              discardTop={seq13State.discard_top}
              canDraw={seq13CanDrawPile}
              onDraw={handleSeq13Draw}
            />
            <Sequence13Hand
              hand={seq13State.your_hand}
              canDiscard={seq13CanDiscard}
              onDiscard={handleSeq13Discard}
            />
          </div>
        )}
      </main>

      <VictoryModal
        visible={showVictory}
        winnerId={victoryData?.winner_id}
        rankings={victoryData?.rankings || []}
        players={gameState?.players || {}}
        word={word}
        currentUserId={user.id}
        isHost={isHost}
        onContinue={handleContinue}
        onLeaveRoom={handleLeaveRoom}
      />

      <DrawingGameOver
        visible={!!drawingGameOver}
        winners={drawingGameOver?.winners}
        players={drawingGameOver?.players || {}}
        currentUserId={user.id}
        isHost={isHost}
        onContinue={handleContinue}
        onLeaveRoom={handleLeaveRoom}
      />

      <Sequence13MatchEnd
        visible={!!seq13MatchOver}
        data={seq13MatchOver}
        currentUserId={user.id}
        isHost={isHost}
        onPlayAgain={handlePlayAgainSeq13}
        onLeaveLobby={handleContinue}
      />
    </div>
  );
}
