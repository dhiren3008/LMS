import { useEffect, useRef } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { finishInitializing, verifySession } from '@/features/auth/authSlice';
import { HomePage } from '@/features/courses/HomePage';

function App() {
  const dispatch = useAppDispatch();
  const isInitializing = useAppSelector((state) => state.auth.isInitializing);
  const didVerifyRef = useRef(false);

  useEffect(() => {
    if (didVerifyRef.current) return;
    didVerifyRef.current = true;

    if (isInitializing) {
      dispatch(verifySession());
    } else {
      dispatch(finishInitializing());
    }
  }, [dispatch, isInitializing]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  );
}

export default App;
