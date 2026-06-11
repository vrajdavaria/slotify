import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders slotify loader copy", () => {
  render(<App />);
  expect(screen.getByText(/booking flow, but styled like it means it/i)).toBeInTheDocument();
});
