import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getCurrentUser } from "../services/authApi";
import { restoreSession, sessionCheckFailed } from "../features/auth/authSlice";
import PageLoader from "../components/common/PageLoader";

function SessionBootstrap({ children }) {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);

  useEffect(() => {
    let ignore = false;

    async function checkSession() {
      try {
        const user = await getCurrentUser();

        if (!ignore) {
          dispatch(restoreSession(user));
        }
      } catch {
        if (!ignore) {
          dispatch(sessionCheckFailed());
        }
      }
    }

    checkSession();

    return () => {
      ignore = true;
    };
  }, [dispatch]);

  if (status === "checking") {
    return <PageLoader />;
  }

  return children;
}

export default SessionBootstrap;
