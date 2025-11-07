import { useState, useEffect, useRef } from 'react';
import { Renderer, Stave, StaveNote, Voice, Formatter } from 'vexflow';

// Constants
const NOTE_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const OCTAVES = [4, 5];
const VALID_NOTES = [];

// Generate valid notes (C4-C5, D4-D5, etc.)
NOTE_NAMES.forEach(noteName => {
  OCTAVES.forEach(octave => {
    VALID_NOTES.push(`${noteName}${octave}`);
  });
});

// Extract base note name from note string (e.g., "C4" -> "C")
const getBaseNoteName = (noteString) => {
  return noteString.charAt(0);
};

// Get a random note from valid notes
const getRandomNote = () => {
  const randomIndex = Math.floor(Math.random() * VALID_NOTES.length);
  return VALID_NOTES[randomIndex];
};

const NoteQuiz = () => {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const [currentNote, setCurrentNote] = useState(getRandomNote);
  const [selectedNote, setSelectedNote] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [showNext, setShowNext] = useState(false);
  const [resizeTrigger, setResizeTrigger] = useState(0);

  // Render staff with note whenever currentNote changes
  useEffect(() => {
    if (!currentNote) return;

    // Setup canvas and renderer
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Calculate canvas dimensions based on container width
    const container = canvas.parentElement;
    if (!container) return;
    
    const containerWidth = container.clientWidth || 300;
    const padding = 16; // Account for container padding (p-2 sm:p-4)
    const canvasWidth = Math.max(280, Math.min(containerWidth - padding * 2, 600)); // Min 280px, max 600px
    const canvasHeight = 180;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Clear previous renderer if exists
    if (rendererRef.current) {
      const oldCtx = rendererRef.current.getContext();
      oldCtx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const renderer = new Renderer(canvas, Renderer.Backends.CANVAS);
    rendererRef.current = renderer;

    const ctx = renderer.getContext();
    const staveWidth = canvasWidth - 40;

    // Create stave
    const stave = new Stave(20, 40, staveWidth);
    stave.addClef('treble');
    stave.setContext(ctx).draw();

    // Parse note to get note name and octave
    const baseNote = getBaseNoteName(currentNote);
    const octave = parseInt(currentNote.charAt(1));

    // Map note to Vexflow note string
    // Vexflow uses format like "C/4", "D/4", etc.
    const vexflowNote = `${baseNote}/${octave}`;

    // Create a whole note
    const note = new StaveNote({
      clef: 'treble',
      keys: [vexflowNote],
      duration: 'w', // whole note
    });

    // Create voice and format
    const voice = new Voice({ num_beats: 1, beat_value: 4 });
    voice.addTickables([note]);

    const formatter = new Formatter().joinVoices([voice]).format([voice], staveWidth - 60);

    // Draw note
    voice.draw(ctx, stave);
  }, [currentNote, resizeTrigger]);

  // Handle window resize - re-render canvas when window size changes
  useEffect(() => {
    let resizeTimeout;
    const handleResize = () => {
      // Debounce resize events to avoid excessive re-renders
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (currentNote) {
          // Trigger re-render by incrementing resize trigger
          setResizeTrigger(prev => prev + 1);
        }
      }, 200);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimeout);
    };
  }, [currentNote]);

  // Handle note selection
  const handleNoteSelect = (noteName) => {
    if (showNext) return; // Prevent selection after answer is shown

    setSelectedNote(noteName);
    const correctNoteName = getBaseNoteName(currentNote);

    if (noteName === correctNoteName) {
      setFeedback('Correct!');
    } else {
      setFeedback(`Incorrect. The correct answer is ${correctNoteName}`);
    }

    setShowNext(true);
  };

  // Handle next button click
  const handleNext = () => {
    const newNote = getRandomNote();
    setCurrentNote(newNote);
    setSelectedNote(null);
    setFeedback('');
    setShowNext(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-2 sm:p-4 bg-gray-50">
      <div className="w-full max-w-2xl flex flex-col items-center space-y-3 sm:space-y-6 px-2">
        {/* Staff Canvas Container */}
        <div className="w-full flex justify-center bg-white rounded-lg shadow-md p-2 sm:p-4">
          <canvas ref={canvasRef} className="max-w-full" />
        </div>

        {/* Note Selection Buttons */}
        <div className="w-full">
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-4">
            {NOTE_NAMES.map((noteName) => (
              <button
                key={noteName}
                onClick={() => handleNoteSelect(noteName)}
                disabled={showNext}
                className={`
                  px-2 sm:px-4 py-2.5 sm:py-3.5 text-base sm:text-xl font-semibold rounded-lg
                  transition-colors duration-200 min-h-[44px]
                  ${
                    selectedNote === noteName
                      ? 'bg-blue-600 text-white'
                      : showNext
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-500 text-white hover:bg-blue-600 active:bg-blue-700'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {noteName}
              </button>
            ))}
          </div>
        </div>

        {/* Feedback Message */}
        {feedback && (
          <div
            className={`
              w-full text-center py-2 sm:py-3 px-3 sm:px-4 rounded-lg font-medium text-base sm:text-lg
              ${
                feedback.startsWith('Correct')
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }
            `}
          >
            {feedback}
          </div>
        )}

        {/* Next Button */}
        {showNext && (
          <button
            onClick={handleNext}
            className="
              w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3.5
              bg-green-500 text-white text-base sm:text-lg font-semibold rounded-lg
              hover:bg-green-600 active:bg-green-700
              transition-colors duration-200
              min-h-[44px]
            "
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
};

export default NoteQuiz;

