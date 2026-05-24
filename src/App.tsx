import { BrowserRouter, Route, Routes } from "react-router";
import Home from "./home";
import Grid from "./grid";
import VideoEditor from "./VideoEditor";
import VideoEdit from "./new/VideoEdit";

function App() {
    return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/grid" element={<Grid />} />
        <Route path="/editor" element={<VideoEditor/>} />
        <Route path="/editorTwo" element={<VideoEdit/>} />
      </Routes>
    </BrowserRouter>
  );

}

export default App;
