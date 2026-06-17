-- Trigger to check if all ordered/served items in a session are served and paid.
-- If they are, mark the session as inactive and completed automatically.
CREATE OR REPLACE FUNCTION check_and_complete_session()
RETURNS TRIGGER AS $$
DECLARE
    v_session_id UUID;
    v_total_items INT;
    v_served_and_paid_items INT;
BEGIN
    -- Determine session ID from the modified cart item
    IF TG_OP = 'DELETE' THEN
        v_session_id := OLD.session_id;
    ELSE
        v_session_id := NEW.session_id;
    END IF;

    -- Count total non-cancelled ordered/served items
    SELECT COUNT(*), COUNT(CASE WHEN is_paid = true AND status = 'served' THEN 1 END)
    INTO v_total_items, v_served_and_paid_items
    FROM cart_items
    WHERE session_id = v_session_id
      AND status IN ('ordered', 'served');

    -- If there are any items and all of them are served and paid, complete the session
    IF v_total_items > 0 AND v_total_items = v_served_and_paid_items THEN
        UPDATE sessions
        SET is_active = false, status = 'completed'
        WHERE id = v_session_id;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_and_complete_session ON cart_items;

CREATE TRIGGER trg_check_and_complete_session
AFTER INSERT OR UPDATE OR DELETE ON cart_items
FOR EACH ROW EXECUTE FUNCTION check_and_complete_session();
