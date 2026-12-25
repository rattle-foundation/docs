pub fn total(prices: &[u32]) -> u32 {
    let mut sum = 0;
    for price in prices {
        sum += price;
    }
    sum
}

pub fn cheapest(prices: &[u32]) -> Option<u32> {
    prices.iter().copied().min()
}
