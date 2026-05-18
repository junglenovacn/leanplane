import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from '@/pages/Home';
import CreateRoom from '@/pages/instructor/CreateRoom';
import InstructorConsole from '@/pages/instructor/InstructorConsole';
import Dashboard from '@/pages/instructor/Dashboard';
import JoinRoom from '@/pages/student/JoinRoom';
import Station from '@/pages/student/Station';
import Review from '@/pages/Review';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/instructor/create" element={<CreateRoom />} />
        <Route path="/instructor/room/:roomId" element={<InstructorConsole />} />
        <Route path="/instructor/dashboard/:roomId" element={<Dashboard />} />
        <Route path="/student/join/:roomId" element={<JoinRoom />} />
        <Route path="/student/station/:roomId" element={<Station />} />
        <Route path="/review/:roomId" element={<Review />} />
      </Routes>
    </Router>
  );
}
