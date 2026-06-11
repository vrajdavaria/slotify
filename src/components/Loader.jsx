import React, { useEffect, useState } from "react";

const loaderLetters = ["S", "L", "O", "T", "I", "F", "Y"];

function Loader({ subtitle = "Preparing your workspace", showProgress = false, variant = "startup", embedded = false }) {
  const [count, setCount] = useState(1);
  const [pulseTick, setPulseTick] = useState(0);
  const showWordAnimation = !showProgress || variant === "login";

  useEffect(() => {
    const docEl = document.documentElement;
    const body = document.body;

    if (!body) {
      return undefined;
    }

    const scrollY = window.scrollY;
    const previous = {
      docOverflow: docEl.style.overflow,
      docOverscroll: docEl.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
    };

    const preventWheelTouch = (event) => {
      event.preventDefault();
    };

    const preventScrollKeys = (event) => {
      const blockedKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
      if (blockedKeys.includes(event.key)) {
        event.preventDefault();
      }
    };

    docEl.style.overflow = "hidden";
    docEl.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    window.addEventListener("wheel", preventWheelTouch, { passive: false });
    window.addEventListener("touchmove", preventWheelTouch, { passive: false });
    window.addEventListener("keydown", preventScrollKeys, { passive: false });

    return () => {
      window.removeEventListener("wheel", preventWheelTouch);
      window.removeEventListener("touchmove", preventWheelTouch);
      window.removeEventListener("keydown", preventScrollKeys);

      docEl.style.overflow = previous.docOverflow;
      docEl.style.overscrollBehavior = previous.docOverscroll;
      body.style.overflow = previous.bodyOverflow;
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.left = previous.bodyLeft;
      body.style.right = previous.bodyRight;
      body.style.width = previous.bodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, []);

  useEffect(() => {
    if (!showProgress) {
      setCount(0);
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCount((current) => {
        if (current >= 100) {
          window.clearInterval(timer);
          return 100;
        }

        return current + 1;
      });
    }, 40);

    return () => window.clearInterval(timer);
  }, [showProgress]);

  useEffect(() => {
    if (variant !== "login") {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setPulseTick((current) => current + 1);
    }, 60);

    return () => window.clearInterval(timer);
  }, [variant]);

  const animatedSubtitle = variant === "login"
    ? `${subtitle}${".".repeat((pulseTick % 3) + 1)}`
    : subtitle;

  return (
    <div
      className={`loader-container loader-container-${variant} ${embedded ? "loader-container-embedded" : ""}`}
      style={
        variant === "login"
          ? {
            background: embedded ? "transparent" : "rgba(251, 233, 208, 0.98)",
          }
          : undefined
      }
    >
      <div className={`loader-stage ${showProgress ? "loader-stage-with-progress" : ""}`}>
        {variant === "login" ? (
          <div className="loader-login-spinner" aria-hidden="true">
            <div
              className="loader-login-spinner-ring"
              style={{ transform: `rotate(${pulseTick * 8}deg)` }}
            ></div>
          </div>
        ) : null}

        {showWordAnimation ? (
          <div className="loader-word-wrap" aria-hidden="true">
            <div className="loader-word-glow"></div>
            <h1 className="loader-title loader-title-squash" aria-label="SLOTIFY">
              {loaderLetters.map((letter, index) => (
                <span
                  key={`${letter}-${index}`}
                  style={{
                    "--letter-index": index,
                    ...(variant === "login"
                      ? {
                        transform: `translateY(${Math.sin((pulseTick + index * 3) * 0.35) * 5}px)`,
                        opacity: `${0.72 + Math.abs(Math.sin((pulseTick + index * 2) * 0.24)) * 0.28}`,
                      }
                      : {}),
                  }}
                  className="loader-letter"
                >
                  {letter}
                </span>
              ))}
            </h1>
          </div>
        ) : null}

        <div className="loader-copy">
          <p className="loader-subtitle">{animatedSubtitle}</p>
        </div>

        {showProgress ? (
          <div className="loader-progress">
            <span className="loader-progress-number">{count}%</span>
            <div className="loader-progress-bar">
              <div className="loader-progress-fill" style={{ width: `${count}%` }}></div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Loader;
