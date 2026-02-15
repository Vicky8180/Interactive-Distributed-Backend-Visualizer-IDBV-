-- Additional seed data for testing

-- Generate more test users
DO $$
BEGIN
    FOR i IN 1..100 LOOP
        INSERT INTO users (name, email)
        VALUES (
            'User ' || i,
            'user' || i || '@example.com'
        )
        ON CONFLICT (email) DO NOTHING;
    END LOOP;
END $$;

-- Insert sample resources
INSERT INTO resources (user_id, data, processed)
SELECT 
    (random() * 4 + 1)::INTEGER,
    '{"type": "sample", "value": ' || generate_series || '}',
    FALSE
FROM generate_series(1, 50)
ON CONFLICT DO NOTHING;
