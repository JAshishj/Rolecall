import { Route, Routes } from "react-router-dom";
import Admin from "./Pages/Admin.jsx";
import Board from "./Pages/Board.jsx";
import Home from "./Pages/Home.jsx";
import NotFound from "./Pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/rooms/:code" element={<Board />} />
      <Route path="/admin/:code" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
