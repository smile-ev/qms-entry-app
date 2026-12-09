import { Navigate, Route, Routes } from "react-router-dom";
import { StoreProvider } from "./context/StoreContext";
import { MobileFlowDoc } from "./pages/mobile/MobileFlowDoc";
import { MobileHome } from "./pages/mobile/MobileHome";
import { MobileLayout } from "./pages/mobile/MobileLayout";
import { MobileMachDoc } from "./pages/mobile/MobileMachDoc";
import { MobileStructDoc } from "./pages/mobile/MobileStructDoc";
import { PcDashboard } from "./pages/pc/PcDashboard";
import { PcFlowList } from "./pages/pc/PcFlowList";
import { PcLayout } from "./pages/pc/PcLayout";
import { PcMachList } from "./pages/pc/PcMachList";
import { PcStructList } from "./pages/pc/PcStructList";

export default function App() {
  return (
    <StoreProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/m" replace />} />
        <Route path="/m" element={<MobileLayout />}>
          <Route index element={<MobileHome />} />
          <Route path="flow/:id" element={<MobileFlowDoc />} />
          <Route path="struct/:id" element={<MobileStructDoc />} />
          <Route path="mach/:id" element={<MobileMachDoc />} />
        </Route>
        <Route path="/pc" element={<PcLayout />}>
          <Route index element={<PcDashboard />} />
          <Route path="flow" element={<PcFlowList />} />
          <Route path="struct" element={<PcStructList />} />
          <Route path="mach" element={<PcMachList />} />
        </Route>
        <Route path="*" element={<Navigate to="/m" replace />} />
      </Routes>
    </StoreProvider>
  );
}