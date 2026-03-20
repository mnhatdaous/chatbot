import { useState, useEffect, useRef } from "react";

const SUGGESTIONS = [
  "Ask me anything...",
  "Summarize a document for me",
  "Help me write an email",
  "Explain a concept in simple terms",
  "Analyze this image for me",
  "Translate this text",
];

const TYPING_SPEED = 50;
const DELETING_SPEED = 30;
const PAUSE_BEFORE_DELETE = 2000;
const PAUSE_BEFORE_TYPE = 500;

export default function useTypingPlaceholder(isActive) {
  const [placeholder, setPlaceholder] = useState("");
  const indexRef = useRef(0);

  useEffect(() => {
    if (!isActive) {
      setPlaceholder("Ask chatbot...");
      return;
    }

    let timeout;
    let charIndex = 0;
    let deleting = false;

    function tick() {
      const current = SUGGESTIONS[indexRef.current];

      if (!deleting) {
        charIndex++;
        setPlaceholder(current.slice(0, charIndex));

        if (charIndex === current.length) {
          deleting = true;
          timeout = setTimeout(tick, PAUSE_BEFORE_DELETE);
          return;
        }
        timeout = setTimeout(tick, TYPING_SPEED);
      } else {
        charIndex--;
        setPlaceholder(current.slice(0, charIndex));

        if (charIndex === 0) {
          deleting = false;
          indexRef.current = (indexRef.current + 1) % SUGGESTIONS.length;
          timeout = setTimeout(tick, PAUSE_BEFORE_TYPE);
          return;
        }
        timeout = setTimeout(tick, DELETING_SPEED);
      }
    }

    timeout = setTimeout(tick, PAUSE_BEFORE_TYPE);

    return () => clearTimeout(timeout);
  }, [isActive]);

  return placeholder;
}
