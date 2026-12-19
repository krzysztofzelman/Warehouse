namespace Warehouse.Api.Services
{
    public class StockService
    {
        public int Quantity { get; set; }
        public decimal Price { get; set; }

        public decimal CalculateStockValue()
        {
            if (Quantity < 0)
            {
                return 0;
            }
            else if (Price <= 0)
            {
                return 0;
            }
            else
            {
                return Quantity * Price;
            }
        }
    }
}