import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download } from 'lucide-react';
import { exportChart } from '../utils/chartExport';
import type { RevenueCohort } from '../types';

interface RevenueCohortsProps {
  data: RevenueCohort[];
}

export const RevenueCohorts: React.FC<RevenueCohortsProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; content: string }>({
    visible: false,
    x: 0,
    y: 0,
    content: ''
  });

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const margin = { top: 40, right: 40, bottom: 80, left: 100 };
    const width = Math.max(600, data.length * 60) - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    svg.attr('width', width + margin.left + margin.right)
       .attr('height', height + margin.top + margin.bottom);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(data.map(d => d.cohort))
      .range([0, width])
      .padding(0.1);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.totalRevenue) || 1000])
      .range([height, 0]);

    // Color scale based on average revenue per customer
    const colorScale = d3.scaleSequential(d3.interpolateBlues)
      .domain(d3.extent(data, d => d.avgRevenuePerCustomer) as [number, number]);

    // Add grid lines
    const yTicks = yScale.ticks(6);

    g.selectAll('.grid-line-y')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('class', 'grid-line-y')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', '#f7fafc')
      .attr('stroke-width', 1);

    // Create bars
    g.selectAll('.revenue-bar')
      .data(data)
      .enter()
      .append('rect')
      .attr('class', 'revenue-bar')
      .attr('x', d => xScale(d.cohort) || 0)
      .attr('y', d => yScale(d.totalRevenue))
      .attr('width', xScale.bandwidth())
      .attr('height', d => height - yScale(d.totalRevenue))
      .attr('fill', d => colorScale(d.avgRevenuePerCustomer))
      .attr('stroke', '#e2e8f0')
      .attr('stroke-width', 1)
      .style('cursor', 'pointer')
      .on('mouseenter', function(event, d) {
        d3.select(this)
          .attr('stroke', '#374151')
          .attr('stroke-width', 2);

        const rect = (event.target as SVGRectElement).getBoundingClientRect();
        setTooltip({
          visible: true,
          x: rect.left + rect.width / 2,
          y: rect.top - 10,
          content: `${d.cohort}: $${d.totalRevenue.toLocaleString()} total ($${d.avgRevenuePerCustomer.toFixed(2)} per customer, ${d.customerCount} customers)`
        });
      })
      .on('mouseleave', function() {
        d3.select(this)
          .attr('stroke', '#e2e8f0')
          .attr('stroke-width', 1);

        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // Add value labels on top of bars
    g.selectAll('.bar-label')
      .data(data)
      .enter()
      .append('text')
      .attr('class', 'bar-label')
      .attr('x', d => (xScale(d.cohort) || 0) + xScale.bandwidth() / 2)
      .attr('y', d => yScale(d.totalRevenue) - 5)
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('font-weight', '500')
      .style('fill', '#374151')
      .style('pointer-events', 'none')
      .text(d => `$${d.totalRevenue >= 1000
        ? (d.totalRevenue / 1000).toFixed(1) + 'k'
        : d.totalRevenue.toFixed(0)}`);

    // Add customer count labels
    g.selectAll('.customer-label')
      .data(data)
      .enter()
      .append('text')
      .attr('class', 'customer-label')
      .attr('x', d => (xScale(d.cohort) || 0) + xScale.bandwidth() / 2)
      .attr('y', d => yScale(d.totalRevenue) + 15)
      .attr('text-anchor', 'middle')
      .style('font-size', '10px')
      .style('fill', '#6b7280')
      .style('pointer-events', 'none')
      .text(d => `${d.customerCount} customers`);

    // Add axes
    const xAxis = d3.axisBottom(xScale);

    const yAxis = d3.axisLeft(yScale)
      .ticks(6)
      .tickFormat((d) => `$${Number(d) >= 1000 ? (Number(d) / 1000).toFixed(0) + 'k' : Number(d)}`);

    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis)
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568')
      .attr('transform', 'rotate(-45)')
      .attr('text-anchor', 'end');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568');

    // Axis labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 65)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Acquisition Cohort');

    g.append('text')
      .attr('x', -height / 2)
      .attr('y', -70)
      .attr('text-anchor', 'middle')
      .attr('transform', `rotate(-90, ${-height / 2}, -70)`)
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Total Revenue');

    // Legend for color scale
    const legendWidth = 150;
    const legendHeight = 15;
    const legend = g.append('g')
      .attr('transform', `translate(${width - legendWidth}, 10)`);

    // Create gradient for legend
    const defs = svg.append('defs');
    const gradient = defs.append('linearGradient')
      .attr('id', 'revenue-gradient');

    const domain = colorScale.domain();
    gradient.selectAll('stop')
      .data(d3.range(0, 1.1, 0.1))
      .enter()
      .append('stop')
      .attr('offset', d => `${d * 100}%`)
      .attr('stop-color', d => colorScale(domain[0] + d * (domain[1] - domain[0])));

    legend.append('rect')
      .attr('width', legendWidth)
      .attr('height', legendHeight)
      .style('fill', 'url(#revenue-gradient)')
      .attr('stroke', '#cbd5e0')
      .attr('stroke-width', 1);

    legend.append('text')
      .attr('x', 0)
      .attr('y', -5)
      .style('font-size', '11px')
      .style('fill', '#4a5568')
      .text(`$${domain[0].toFixed(0)}`);

    legend.append('text')
      .attr('x', legendWidth)
      .attr('y', -5)
      .attr('text-anchor', 'end')
      .style('font-size', '11px')
      .style('fill', '#4a5568')
      .text(`$${domain[1].toFixed(0)}`);

    legend.append('text')
      .attr('x', legendWidth / 2)
      .attr('y', -20)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Avg Revenue per Customer');

  }, [data]);

  const handleExport = () => {
    if (svgRef.current) {
      exportChart(svgRef.current, 'revenue-cohorts.png');
    }
  };

  return (
    <div className="relative">
      <div className="flex justify-end mb-4">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          <Download className="w-4 h-4" />
          Export PNG
        </button>
      </div>

      <div className="overflow-x-auto">
        <svg ref={svgRef} className="block mx-auto" />
      </div>

      {tooltip.visible && (
        <div
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)'
          }}
        >
          {tooltip.content}
        </div>
      )}
    </div>
  );
};