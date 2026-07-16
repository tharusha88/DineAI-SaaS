-- Enforce PayHere order transaction uniqueness at database level
CREATE UNIQUE INDEX IF NOT EXISTS unique_payhere_payments 
ON payments (payment_method) 
WHERE (payment_method LIKE 'payhere:%');
