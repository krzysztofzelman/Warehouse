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

        public int CalculateStockBalance(int requestedQuantity)
        {
            return Quantity - requestedQuantity;
        }

        public int CalculateShortage(int requestedQuantity)
        {
            if (requestedQuantity <= 0)
            {
                return 0;
            }

            if (requestedQuantity > Quantity)
            {
                return requestedQuantity - Quantity;
            }

            return 0;
        }
    }
}